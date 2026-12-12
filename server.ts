import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Allowed hosts for public Google Photos shared album resolution
const GOOGLE_PHOTOS_ALLOWED_HOSTS = new Set([
  'photos.app.goo.gl',
  'photos.google.com',
]);

// Temporary in-memory mobile-to-TV pairing queue (expires in 15 minutes)
const pairingStore = new Map();

function cleanExpiredPairings() {
  const now = Date.now();
  for (const [code, entry] of pairingStore.entries()) {
    if (now - entry.updatedAt > 15 * 60 * 1000) {
      pairingStore.delete(code);
    }
  }
}

function isPrivateOrLoopbackHost(hostname: string) {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  const ipVersion = net.isIP(hostname);
  if (ipVersion === 4) {
    const parts = hostname.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  } else if (ipVersion === 6) {
    if (lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) {
      return true;
    }
  }
  return false;
}

function parseSafeExternalUrl(raw: string) {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (isPrivateOrLoopbackHost(parsed.hostname)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function fetchGooglePhotosAlbum(initialUrl: string) {
  let currentUrl = initialUrl;
  let response = null;

  for (let hop = 0; hop < 5; hop += 1) {
    const parsed = parseSafeExternalUrl(currentUrl);
    if (!parsed || !GOOGLE_PHOTOS_ALLOWED_HOSTS.has(parsed.hostname)) {
      throw new Error('Only public Google Photos share links (photos.app.goo.gl or photos.google.com) are supported for album scraping.');
    }

    response = await fetch(parsed.toString(), {
      method: 'GET',
      redirect: 'manual',
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) break;
      const nextUrl = new URL(location, parsed).toString();
      const nextParsed = parseSafeExternalUrl(nextUrl);
      if (!nextParsed || !GOOGLE_PHOTOS_ALLOWED_HOSTS.has(nextParsed.hostname)) {
        throw new Error('This album link redirected to a sign-in or unsupported page. Ensure Link Sharing is turned on in Google Photos.');
      }
      currentUrl = nextUrl;
      continue;
    }

    break;
  }

  if (!response || !response.ok) {
    throw new Error(`Could not load shared album (status ${response ? response.status : 'unknown'}).`);
  }

  const html = await response.text();

  // Extract album title from og:title or <title>
  const ogTitleMatch = html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i)
    || html.match(/<meta\s+content=["']([^"']+)["']\s+property=["']og:title["']/i);
  const titleTagMatch = html.match(/<title>([^<]+)<\/title>/i);
  const rawTitle = (ogTitleMatch?.[1] || titleTagMatch?.[1] || 'Shared Google Photos Album')
    .replace(/ - Google Photos$/i, '')
    .trim();

  // Extract Google Photos CDN URLs (lh3.googleusercontent.com)
  const urlPattern = /https:\/\/lh3\.googleusercontent\.com\/(?:pw\/|p\/)?[A-Za-z0-9_-]{24,}(?:=[A-Za-z0-9_=-]+)?/g;
  const matches = html.match(urlPattern) || [];

  const seenBases = new Set();
  const photos = [];

  for (const rawMatch of matches) {
    // Strip trailing size modifier to normalize and deduplicate
    const baseUrl = rawMatch.split('=')[0];
    if (seenBases.has(baseUrl)) continue;
    // Skip tiny profile avatars or UI icons when explicitly tagged small
    const modifier = rawMatch.slice(baseUrl.length);
    if (/=(s|w)(16|24|32|36|40|48|64|72|96)\b/.test(modifier)) continue;

    seenBases.add(baseUrl);
    const highResUrl = `${baseUrl}=w2048-h1152-no`;
    const thumbUrl = `${baseUrl}=w800-h450-c`;
    photos.push({
      id: `gp-${photos.length + 1}-${baseUrl.slice(-8)}`,
      url: highResUrl,
      thumbnailUrl: thumbUrl,
      title: `${rawTitle} · Photo ${photos.length + 1}`,
      source: 'Google Photos Share',
      meta: 'Shared Album · HD',
    });

    if (photos.length >= 120) break;
  }

  if (photos.length === 0) {
    throw new Error('No photos found at that link. Make sure the album has "Link sharing" enabled or paste direct image URLs.');
  }

  return {
    albumTitle: rawTitle || 'Shared Album',
    photos,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/fetch-album', async (req, res) => {
    try {
      const input = typeof req.body?.input === 'string' ? req.body.input.trim() : '';
      if (!input) {
        res.status(400).json({ error: 'Please paste a Google Photos shared album link or one or more image URLs.' });
        return;
      }

      // Split potential multi-line or comma-separated direct URLs
      const tokens = input
        .split(/[\n,\s]+/)
        .map((item: string) => item.trim())
        .filter(Boolean);

      if (tokens.length === 1) {
        const parsed = parseSafeExternalUrl(tokens[0]);
        if (!parsed) {
          res.status(400).json({ error: 'Invalid URL. Please enter a valid https:// link.' });
          return;
        }

        if (GOOGLE_PHOTOS_ALLOWED_HOSTS.has(parsed.hostname)) {
          const result = await fetchGooglePhotosAlbum(parsed.toString());
          res.json(result);
          return;
        }
      }

      // Otherwise treat tokens as direct image URLs
      const validUrls = [];
      for (const token of tokens) {
        const parsed = parseSafeExternalUrl(token);
        if (parsed && !GOOGLE_PHOTOS_ALLOWED_HOSTS.has(parsed.hostname)) {
          validUrls.push(parsed.toString());
        }
      }

      if (validUrls.length === 0) {
        res.status(400).json({ error: 'No valid public image URLs or Google Photos share links were detected.' });
        return;
      }

      const photos = validUrls.slice(0, 100).map((url, idx) => {
        let filename = `Photo ${idx + 1}`;
        try {
          const pathname = new URL(url).pathname;
          const lastSegment = pathname.split('/').filter(Boolean).pop();
          if (lastSegment) {
            filename = decodeURIComponent(lastSegment).replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ');
          }
        } catch {
          // keep fallback title
        }
        return {
          id: `url-${Date.now()}-${idx}`,
          url,
          thumbnailUrl: url,
          title: filename || `Image ${idx + 1}`,
          source: 'Direct URL',
          meta: 'External Image',
        };
      });

      res.json({
        albumTitle: photos.length === 1 ? 'Single Image Import' : `Imported Collection (${photos.length})`,
        photos,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch album from that link.';
      res.status(422).json({ error: message });
    }
  });

  // Mobile companion QR pairing routes
  app.post('/api/pair/:code', (req, res) => {
    cleanExpiredPairings();
    const code = String(req.params.code || '').replace(/[^A-Z0-9-]/gi, '').toUpperCase();
    const input = typeof req.body?.input === 'string' ? req.body.input.trim() : '';
    if (!code || code.length < 4 || code.length > 16 || !input) {
      res.status(400).json({ error: 'Valid pairing code and link are required.' });
      return;
    }
    pairingStore.set(code, { input, updatedAt: Date.now() });
    res.json({ ok: true });
  });

  app.get('/api/pair/:code', (req, res) => {
    cleanExpiredPairings();
    const code = String(req.params.code || '').replace(/[^A-Z0-9-]/gi, '').toUpperCase();
    const entry = pairingStore.get(code);
    if (!entry) {
      res.json({ pending: true });
      return;
    }
    pairingStore.delete(code);
    res.json({ pending: false, input: entry.input });
  });

  // Search playable music tracks via iTunes Search API with Deezer fallback
  app.get('/api/music/search', async (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!rawQuery) {
      res.status(400).json({ error: 'Please enter a song, artist, or mood to search.' });
      return;
    }

    const query = rawQuery.slice(0, 120);
    const results = [];

    try {
      const itunesRes = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=12`,
        { signal: AbortSignal.timeout(6000) }
      );
      if (itunesRes.ok) {
        const data = await itunesRes.json();
        const items = Array.isArray(data?.results) ? data.results : [];
        for (const item of items) {
          const previewUrl = typeof item?.previewUrl === 'string' ? item.previewUrl : '';
          if (!previewUrl.startsWith('https://')) continue;
          results.push({
            id: `itunes-${item.trackId || results.length}`,
            title: String(item.trackName || 'Untitled Track'),
            artist: String(item.artistName || 'Unknown Artist'),
            album: String(item.collectionName || ''),
            artworkUrl: typeof item.artworkUrl100 === 'string' ? item.artworkUrl100.replace('100x100bb', '300x300bb') : '',
            previewUrl,
            source: 'Music Catalog',
          });
        }
      }
    } catch {
      // Fall through to Deezer fallback
    }

    if (results.length === 0) {
      try {
        const deezerRes = await fetch(
          `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=12`,
          { signal: AbortSignal.timeout(6000) }
        );
        if (deezerRes.ok) {
          const data = await deezerRes.json();
          const items = Array.isArray(data?.data) ? data.data : [];
          for (const item of items) {
            const previewUrl = typeof item?.preview === 'string' ? item.preview : '';
            if (!previewUrl.startsWith('https://')) continue;
            results.push({
              id: `deezer-${item.id || results.length}`,
              title: String(item.title || 'Untitled Track'),
              artist: String(item.artist?.name || 'Unknown Artist'),
              album: String(item.album?.title || ''),
              artworkUrl: typeof item.album?.cover_medium === 'string' ? item.album.cover_medium : '',
              previewUrl,
              source: 'Music Catalog',
            });
          }
        }
      } catch {
        // Return empty array gracefully
      }
    }

    res.json({ results });
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KinoFrame server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
