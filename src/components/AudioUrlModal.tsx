import { FormEvent, useEffect, useRef, useState } from 'react';
import { Music, X } from 'lucide-react';
import { focusTvElement, useTvNavigation } from '../hooks/useTvNavigation';

interface AudioUrlModalProps {
  onClose: () => void;
  onAddAudioUrl: (url: string, title: string) => void;
}

export function AudioUrlModal({ onClose, onAddAudioUrl }: AudioUrlModalProps) {
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useTvNavigation({
    scopeSelector: '#tv-modal-scope',
    enabled: true,
    onBack: onClose,
  });

  useEffect(() => {
    const t = window.setTimeout(() => focusTvElement(inputRef.current), 60);
    return () => window.clearTimeout(t);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setError('Please enter a valid https:// or http:// audio URL.');
        return;
      }
      onAddAudioUrl(parsed.toString(), title.trim() || 'Custom Audio Stream');
      onClose();
    } catch {
      setError('Please enter a valid audio stream or MP3 URL.');
    }
  };

  return (
    <div
      id="tv-modal-scope"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audio-url-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-6 backdrop-blur-md"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl rounded-3xl border border-white/15 bg-[#101014]/95 p-8 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <h2 id="audio-url-title" className="font-display text-2xl font-semibold text-white">
              Add Audio Stream URL
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Paste a direct link to an MP3, OGG, WAV, or ambient radio stream.
            </p>
          </div>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-zinc-900 text-zinc-300 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <label htmlFor="audio-url-input" className="block text-sm font-medium text-zinc-300">
              Audio File or Stream URL
            </label>
            <input
              ref={inputRef}
              id="audio-url-input"
              type="url"
              data-tv-focusable="true"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/ambient-lofi.mp3"
              className="mt-2 w-full rounded-xl border border-white/15 bg-zinc-950 px-4 py-3.5 text-base text-white placeholder:text-zinc-500 focus:border-amber-400"
            />
          </div>

          <div>
            <label htmlFor="audio-title-input" className="block text-sm font-medium text-zinc-300">
              Track Label (Optional)
            </label>
            <input
              id="audio-title-input"
              type="text"
              data-tv-focusable="true"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Evening Lo-Fi Mix"
              className="mt-2 w-full rounded-xl border border-white/15 bg-zinc-950 px-4 py-3.5 text-base text-white placeholder:text-zinc-500 focus:border-amber-400"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
              {error}
            </div>
          )}
        </div>

        <div className="mt-7 flex items-center justify-end gap-3">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-zinc-900 px-5 py-2.5 text-sm font-medium text-zinc-200 hover:border-white/30"
          >
            Cancel
          </button>
          <button
            type="submit"
            data-tv-focusable="true"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-300"
          >
            <Music className="h-4 w-4" />
            <span>Play Track</span>
          </button>
        </div>
      </form>
    </div>
  );
}
