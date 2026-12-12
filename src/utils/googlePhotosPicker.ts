import { PhotoItem } from '../types/gallery';

const PHOTOS_PICKER_SCOPE = 'https://www.googleapis.com/auth/photospicker.mediaitems.readonly';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
  }) => {
    requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
  };
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2;
      };
    };
  }
}

let gsiLoadPromise: Promise<void> | null = null;

export function loadGoogleIdentityServices(): Promise<void> {
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Identity Services.')));
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Could not load Google Identity Services script. Check network access.'));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

export async function requestGooglePhotosAccessToken(clientId: string): Promise<string> {
  await loadGoogleIdentityServices();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google Identity Services did not initialize properly.');
  }

  return new Promise((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: PHOTOS_PICKER_SCOPE,
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(new Error(response.error_description || response.error || 'Google sign-in was cancelled or denied.'));
          return;
        }
        resolve(response.access_token);
      },
    });
    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
}

export interface PickerSession {
  id: string;
  pickerUri: string;
  mediaItemsSet?: boolean;
  pollingConfig?: {
    pollInterval?: string;
    timeoutIn?: string;
  };
}

export async function createPickerSession(accessToken: string): Promise<PickerSession> {
  const res = await fetch('https://photospicker.googleapis.com/v1/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Photos Picker session error (${res.status}): ${text || 'Verify Google Photos Picker API is enabled in your Cloud project.'}`);
  }

  return res.json();
}

export async function getPickerSession(accessToken: string, sessionId: string): Promise<PickerSession> {
  const res = await fetch(`https://photospicker.googleapis.com/v1/sessions/${encodeURIComponent(sessionId)}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Unable to check Picker session (${res.status}).`);
  }

  return res.json();
}

interface PickerMediaItem {
  id: string;
  type?: string;
  createTime?: string;
  mediaFile?: {
    baseUrl?: string;
    filename?: string;
    mimeType?: string;
    mediaFileMetadata?: {
      width?: number;
      height?: number;
    };
  };
}

export async function fetchPickerMediaItems(accessToken: string, sessionId: string): Promise<PhotoItem[]> {
  const res = await fetch(
    `https://photospicker.googleapis.com/v1/mediaItems?sessionId=${encodeURIComponent(sessionId)}&pageSize=100`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!res.ok) {
    throw new Error(`Failed to fetch selected photos (${res.status}).`);
  }

  const data = (await res.json()) as { mediaItems?: PickerMediaItem[] };
  const items = data.mediaItems || [];

  const photos: PhotoItem[] = [];
  for (const item of items) {
    if (item.type && item.type !== 'PHOTO') continue;
    const baseUrl = item.mediaFile?.baseUrl;
    if (!baseUrl) continue;

    // Google Photos Picker baseUrls require the OAuth Bearer token header when fetched.
    // Convert to local Object URLs so <img> tags render seamlessly in full-screen and grid.
    const highResEndpoint = `${baseUrl}=w2048-h1152`;
    let objectUrl = highResEndpoint;
    try {
      const imgRes = await fetch(highResEndpoint, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (imgRes.ok) {
        const blob = await imgRes.blob();
        objectUrl = URL.createObjectURL(blob);
      }
    } catch {
      // fallback to baseUrl if CORS blocks blob fetch
    }

    const filename = item.mediaFile?.filename || `Google Photo ${photos.length + 1}`;
    const width = item.mediaFile?.mediaFileMetadata?.width;
    const height = item.mediaFile?.mediaFileMetadata?.height;
    const dims = width && height ? `${width}×${height}` : 'Google Photos';

    photos.push({
      id: `picker-${item.id}`,
      url: objectUrl,
      thumbnailUrl: objectUrl,
      title: filename.replace(/\.[a-z0-9]+$/i, ''),
      source: 'Google Photos Picker',
      meta: `${dims} · Private Library`,
    });
  }

  return photos;
}
