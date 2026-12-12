import { FormEvent, useEffect, useRef, useState } from 'react';
import { Check, Copy, Save, X } from 'lucide-react';
import { focusTvElement, useTvNavigation } from '../hooks/useTvNavigation';
import { SlideDuration, SlideshowSettings, TransitionMode } from '../types/gallery';

interface SettingsModalProps {
  settings: SlideshowSettings;
  onSave: (next: SlideshowSettings) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState<SlideshowSettings>(settings);
  const [copiedOrigin, setCopiedOrigin] = useState(false);
  const clientIdInputRef = useRef<HTMLInputElement | null>(null);

  useTvNavigation({
    scopeSelector: '#tv-modal-scope',
    enabled: true,
    onBack: onClose,
  });

  useEffect(() => {
    const t = window.setTimeout(() => focusTvElement(clientIdInputRef.current), 60);
    return () => window.clearTimeout(t);
  }, []);

  const currentOrigin = window.location.origin;

  const copyOrigin = async () => {
    try {
      await navigator.clipboard.writeText(currentOrigin);
      setCopiedOrigin(true);
      window.setTimeout(() => setCopiedOrigin(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      googleClientId: draft.googleClientId.trim(),
    });
    onClose();
  };

  return (
    <div
      id="tv-modal-scope"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-6 backdrop-blur-md"
    >
      <form
        onSubmit={handleSubmit}
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/15 bg-[#101014]/95 p-8 shadow-2xl lg:p-10"
      >
        <div className="flex items-start justify-between gap-6 border-b border-white/10 pb-6">
          <div>
            <h2 id="settings-title" className="font-display text-2xl font-semibold text-white sm:text-3xl">
              Gallery &amp; Google Photos Settings
            </h2>
            <p className="mt-1.5 text-base text-zinc-400">
              Configure slideshow pacing, transitions, and your Google Cloud OAuth Client ID.
            </p>
          </div>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-zinc-900 text-zinc-300 transition-colors hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-8 space-y-8">
          {/* Google Cloud OAuth 2.0 Setup */}
          <section className="space-y-4">
            <h3 className="font-display text-lg font-medium text-white">
              Google Photos Picker API Credentials
            </h3>

            <div>
              <label htmlFor="google-client-id" className="block text-sm font-medium text-zinc-300">
                Google Cloud OAuth 2.0 Web Client ID
              </label>
              <input
                ref={clientIdInputRef}
                id="google-client-id"
                type="text"
                data-tv-focusable="true"
                value={draft.googleClientId}
                onChange={(e) => setDraft({ ...draft, googleClientId: e.target.value })}
                placeholder="1234567890-abcdefg.apps.googleusercontent.com"
                className="mt-2 w-full rounded-xl border border-white/15 bg-zinc-950 px-4 py-3.5 font-mono text-sm text-white placeholder:text-zinc-500 focus:border-amber-400"
              />
            </div>

            <div className="rounded-2xl border border-white/10 bg-zinc-950/80 p-5 text-sm text-zinc-300">
              <p className="font-medium text-white">Setup Instructions (Google Cloud Console)</p>
              <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-zinc-400">
                <li>Create or open a project in Google Cloud Console and enable the Google Photos Picker API.</li>
                <li>Configure the OAuth consent screen and add scope <span className="font-mono text-zinc-200">https://www.googleapis.com/auth/photospicker.mediaitems.readonly</span>.</li>
                <li>Create an OAuth 2.0 Client ID (Web application) and add this Authorized JavaScript Origin:</li>
              </ol>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/60 px-4 py-2.5">
                <span className="font-mono text-xs text-amber-300 break-all">{currentOrigin}</span>
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={copyOrigin}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-700"
                >
                  {copiedOrigin ? <Check className="h-3.5 w-3.5 text-amber-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedOrigin ? 'Copied' : 'Copy Origin'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Slideshow Preferences */}
          <section className="space-y-5 border-t border-white/10 pt-6">
            <h3 className="font-display text-lg font-medium text-white">
              Slideshow Preferences
            </h3>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <p className="mb-2.5 text-sm font-medium text-zinc-300">Slide Duration</p>
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-950 p-1.5">
                  {([5, 10, 15] as SlideDuration[]).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => setDraft({ ...draft, duration: sec })}
                      className={`flex-1 rounded-lg py-2.5 font-mono text-sm font-medium transition-colors tabular-nums ${
                        draft.duration === sec
                          ? 'bg-amber-400 text-zinc-950'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-sm font-medium text-zinc-300">Transition Style</p>
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-950 p-1.5">
                  {(['ken-burns', 'crossfade'] as TransitionMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => setDraft({ ...draft, transition: mode })}
                      className={`flex-1 rounded-lg py-2.5 text-sm font-medium transition-colors ${
                        draft.transition === mode
                          ? 'bg-amber-400 text-zinc-950'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {mode === 'ken-burns' ? 'Ken Burns' : 'Crossfade'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => setDraft({ ...draft, showCaptions: !draft.showCaptions })}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-950 px-4 py-3.5 text-left text-sm font-medium text-zinc-200 hover:border-white/25"
              >
                <span>Show Photo Captions</span>
                <span className={draft.showCaptions ? 'text-amber-400' : 'text-zinc-500'}>
                  {draft.showCaptions ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => setDraft({ ...draft, autoPlayMusic: !draft.autoPlayMusic })}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-zinc-950 px-4 py-3.5 text-left text-sm font-medium text-zinc-200 hover:border-white/25"
              >
                <span>Auto-Start Ambient Music</span>
                <span className={draft.autoPlayMusic ? 'text-amber-400' : 'text-zinc-500'}>
                  {draft.autoPlayMusic ? 'On' : 'Off'}
                </span>
              </button>
            </div>
          </section>
        </div>

        <div className="mt-8 flex items-center justify-end gap-3 border-t border-white/10 pt-6">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-zinc-900 px-5 py-3 text-sm font-medium text-zinc-200 hover:border-white/30"
          >
            Cancel
          </button>
          <button
            type="submit"
            data-tv-focusable="true"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-base font-semibold text-zinc-950 hover:bg-amber-300"
          >
            <Save className="h-4 w-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
}
