import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Link2, Loader2, Smartphone, Sparkles, X } from 'lucide-react';
import { focusTvElement, useTvNavigation } from '../hooks/useTvNavigation';
import { PhotoItem } from '../types/gallery';
import { QrCodeBox } from './QrCodeBox';

interface SharedLinkModalProps {
  onClose: () => void;
  onAlbumLoaded: (albumTitle: string, photos: PhotoItem[]) => void;
  onLoadSample: () => void;
}

function generatePairCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'KF-';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function SharedLinkModal({ onClose, onAlbumLoaded, onLoadSample }: SharedLinkModalProps) {
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pairCode] = useState(() => generatePairCode());
  const [pairStatus, setPairStatus] = useState<'waiting' | 'received'>('waiting');

  const inputRef = useRef<HTMLInputElement | null>(null);

  const pairUrl = useMemo(() => {
    const base = window.location.origin + window.location.pathname;
    return `${base}?pair=${encodeURIComponent(pairCode)}`;
  }, [pairCode]);

  useTvNavigation({
    scopeSelector: '#tv-modal-scope',
    enabled: true,
    onBack: onClose,
  });

  useEffect(() => {
    const t = window.setTimeout(() => focusTvElement(inputRef.current), 60);
    return () => window.clearTimeout(t);
  }, []);

  const fetchLink = async (rawInput: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/fetch-album', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: rawInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not load photos from that link.');
      }
      onAlbumLoaded(data.albumTitle || 'Shared Album', data.photos || []);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch photos from that URL.');
    } finally {
      setLoading(false);
    }
  };

  // Poll for mobile companion QR link submission
  useEffect(() => {
    let active = true;
    const interval = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/pair/${encodeURIComponent(pairCode)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (active && !data.pending && typeof data.input === 'string') {
          setPairStatus('received');
          setInputValue(data.input);
          void fetchLink(data.input);
        }
      } catch {
        // ignore transient poll error
      }
    }, 2200);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [pairCode]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) {
      setError('Paste a Google Photos shared album link or one or more direct image URLs.');
      return;
    }
    void fetchLink(inputValue);
  };

  return (
    <div
      id="tv-modal-scope"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shared-link-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-6 backdrop-blur-md"
    >
      <div className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-[#101014]/95 p-8 shadow-2xl lg:p-10">
        <div className="flex items-start justify-between gap-6 border-b border-white/10 pb-6">
          <div>
            <h2 id="shared-link-title" className="font-display text-2xl font-semibold text-white sm:text-3xl">
              Load Shared Album or Image URLs
            </h2>
            <p className="mt-1.5 text-base text-zinc-400">
              Paste a public Google Photos link on this screen, or scan the QR code to send a link from your phone.
            </p>
          </div>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-zinc-900 text-zinc-300 transition-colors hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Scannable Phone Companion QR */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-zinc-950/80 p-6 text-center lg:col-span-5">
            <QrCodeBox value={pairUrl} size={184} label="Scan with phone to paste album link" />
            <div className="mt-4 flex items-center gap-2 text-sm font-medium text-white">
              <Smartphone className="h-4 w-4 text-amber-400" />
              <span>Send from Phone · Code {pairCode}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              {pairStatus === 'received'
                ? 'Link received from phone — loading photos now…'
                : 'Scan with your camera to open the mobile paste sheet and beam the album straight to your TV.'}
            </p>
          </div>

          {/* Right: Direct TV Input & Sample Loader */}
          <form onSubmit={handleSubmit} className="flex flex-col justify-between gap-6 lg:col-span-7">
            <div className="space-y-4">
              <label htmlFor="shared-album-input" className="block text-sm font-medium text-zinc-200">
                Google Photos Shared Link or Direct Image URL(s)
              </label>
              <input
                ref={inputRef}
                id="shared-album-input"
                type="text"
                data-tv-focusable="true"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="https://photos.app.goo.gl/... or https://.../photo.jpg"
                className="w-full rounded-xl border border-white/15 bg-zinc-950 px-4 py-4 text-base text-white placeholder:text-zinc-500 focus:border-amber-400"
              />
              <p className="text-xs leading-relaxed text-zinc-400">
                Ensure Link Sharing is turned on for Google Photos albums. You can also paste multiple direct image URLs separated by spaces or commas.
              </p>

              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                  {error}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  onLoadSample();
                  onClose();
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-900 px-4 py-3 text-sm font-medium text-zinc-100 transition-colors hover:border-white/30"
              >
                <Sparkles className="h-4 w-4 text-amber-400" />
                <span>Load Sample Demo Gallery</span>
              </button>

              <button
                type="submit"
                data-tv-focusable="true"
                disabled={loading}
                className="inline-flex items-center gap-2.5 rounded-xl bg-amber-400 px-6 py-3 text-base font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
                <span>{loading ? 'Fetching Photos…' : 'Load Album'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
