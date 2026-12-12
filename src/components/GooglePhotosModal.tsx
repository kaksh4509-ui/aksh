import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Loader2, Settings, UserCheck, X } from 'lucide-react';
import { focusTvElement, useTvNavigation } from '../hooks/useTvNavigation';
import { PhotoItem } from '../types/gallery';
import {
  createPickerSession,
  fetchPickerMediaItems,
  getPickerSession,
  PickerSession,
  requestGooglePhotosAccessToken,
} from '../utils/googlePhotosPicker';
import { QrCodeBox } from './QrCodeBox';

interface GooglePhotosModalProps {
  clientId: string;
  onClose: () => void;
  onOpenSettings: () => void;
  onPhotosImported: (albumTitle: string, photos: PhotoItem[]) => void;
}

export function GooglePhotosModal({
  clientId,
  onClose,
  onOpenSettings,
  onPhotosImported,
}: GooglePhotosModalProps) {
  const [status, setStatus] = useState<'idle' | 'authenticating' | 'picking' | 'importing'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<PickerSession | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const primaryBtnRef = useRef<HTMLButtonElement | null>(null);

  useTvNavigation({
    scopeSelector: '#tv-modal-scope',
    enabled: true,
    onBack: onClose,
  });

  useEffect(() => {
    const t = window.setTimeout(() => focusTvElement(primaryBtnRef.current), 60);
    return () => window.clearTimeout(t);
  }, []);

  // Poll Google Photos Picker API session until the user completes selection
  useEffect(() => {
    if (status !== 'picking' || !session || !accessToken) return;
    let active = true;

    const pollId = window.setInterval(async () => {
      try {
        const updated = await getPickerSession(accessToken, session.id);
        if (!active) return;
        if (updated.mediaItemsSet) {
          window.clearInterval(pollId);
          setStatus('importing');
          const photos = await fetchPickerMediaItems(accessToken, session.id);
          if (!active) return;
          if (photos.length === 0) {
            setError('No photos were selected in the Google Photos Picker.');
            setStatus('idle');
            return;
          }
          onPhotosImported('Google Photos Selection', photos);
          onClose();
        }
      } catch (err) {
        if (!active) return;
        window.clearInterval(pollId);
        setError(err instanceof Error ? err.message : 'Failed while checking Google Photos selection.');
        setStatus('idle');
      }
    }, 2500);

    return () => {
      active = false;
      window.clearInterval(pollId);
    };
  }, [accessToken, onClose, onPhotosImported, session, status]);

  const handleSignIn = async () => {
    if (!clientId.trim()) {
      onOpenSettings();
      return;
    }

    setError(null);
    setStatus('authenticating');
    try {
      const token = await requestGooglePhotosAccessToken(clientId);
      setAccessToken(token);
      const created = await createPickerSession(token);
      setSession(created);
      setStatus('picking');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
      setStatus('idle');
    }
  };

  return (
    <div
      id="tv-modal-scope"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-photos-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-6 backdrop-blur-md"
    >
      <div className="relative w-full max-w-2xl rounded-3xl border border-white/15 bg-[#101014]/95 p-8 shadow-2xl lg:p-10">
        <div className="flex items-start justify-between gap-6 border-b border-white/10 pb-6">
          <div>
            <h2 id="google-photos-title" className="font-display text-2xl font-semibold text-white sm:text-3xl">
              Google Photos Account
            </h2>
            <p className="mt-1.5 text-base text-zinc-400">
              Connect via Google Identity Services (OAuth 2.0) and Google Photos Picker API.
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

        <div className="mt-8 space-y-6">
          {!clientId.trim() ? (
            <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-6">
              <p className="font-display text-lg font-medium text-white">
                Google Cloud Client ID Required
              </p>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                To browse private Google Photos albums using OAuth 2.0 and the Google Photos Picker API, paste your Google Cloud Web Client ID in Settings.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  ref={primaryBtnRef}
                  type="button"
                  data-tv-focusable="true"
                  onClick={onOpenSettings}
                  className="inline-flex items-center gap-2.5 rounded-xl bg-amber-400 px-5 py-3 text-base font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
                >
                  <Settings className="h-4 w-4" />
                  <span>Open Settings &amp; Paste Client ID</span>
                </button>
              </div>
            </div>
          ) : status === 'picking' && session ? (
            <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-zinc-950/90 p-6 text-center">
              <QrCodeBox value={session.pickerUri} size={196} label="Google Photos Picker QR Code" />
              <p className="mt-4 font-display text-lg font-medium text-white">
                Select Photos in Google Photos Picker
              </p>
              <p className="mt-1.5 max-w-md text-sm text-zinc-400">
                Scan the QR code with your phone or open the picker link in this browser. Your TV gallery will automatically import your selection once you tap Done.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={session.pickerUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-tv-focusable="true"
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
                >
                  <span>Open Google Photos Picker</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
                <span className="inline-flex items-center gap-2 px-3 py-2 text-sm text-zinc-400">
                  <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                  <span>Waiting for selection…</span>
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-zinc-950/90 p-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-lg font-medium text-white">Ready to Connect</p>
                  <p className="mt-1 font-mono text-xs text-zinc-400 truncate max-w-md">
                    Client ID: {clientId}
                  </p>
                </div>
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={onOpenSettings}
                  className="inline-flex items-center gap-2 self-start rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-white/30"
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>Edit Client ID</span>
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  ref={primaryBtnRef}
                  type="button"
                  data-tv-focusable="true"
                  disabled={status !== 'idle'}
                  onClick={handleSignIn}
                  className="inline-flex items-center gap-3 rounded-xl bg-white px-6 py-3.5 text-base font-semibold text-zinc-950 transition-colors hover:bg-zinc-200 disabled:opacity-50"
                >
                  {status === 'authenticating' || status === 'importing' ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <UserCheck className="h-5 w-5 text-zinc-900" />
                  )}
                  <span>
                    {status === 'authenticating'
                      ? 'Waiting for Google Sign-In…'
                      : status === 'importing'
                        ? 'Importing Selected Photos…'
                        : 'Sign in with Google'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
