import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Music, Pause, Play, Search, X } from 'lucide-react';
import { focusTvElement, useTvNavigation } from '../hooks/useTvNavigation';
import { AudioTrack } from '../types/gallery';

interface MusicSearchResult {
  id: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  previewUrl: string;
  source: string;
}

interface MusicSearchModalProps {
  initialQuery: string;
  builtinTracks: AudioTrack[];
  currentTrackId: string;
  isPlaying: boolean;
  onSelectTrack: (track: AudioTrack) => void;
  onTogglePlay: () => void;
  onClose: () => void;
}

const QUICK_SEARCH_PRESETS = [
  'Lo-Fi Chill',
  'Acoustic Guitar',
  'Ambient Piano',
  'Bollywood Acoustic',
  'Synthwave',
];

export function MusicSearchModal({
  initialQuery,
  builtinTracks,
  currentTrackId,
  isPlaying,
  onSelectTrack,
  onTogglePlay,
  onClose,
}: MusicSearchModalProps) {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<MusicSearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  useTvNavigation({
    scopeSelector: '#tv-modal-scope',
    enabled: true,
    onBack: onClose,
  });

  const runSearch = useCallback(async (searchTerm: string) => {
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      setError('Type a song name, artist, or genre to search.');
      return;
    }

    setError(null);
    setLoading(true);
    setHasSearched(true);

    try {
      const res = await fetch(`/api/music/search?q=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not search music right now.');
      }
      setResults(Array.isArray(data.results) ? data.results : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to search music.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => focusTvElement(inputRef.current), 60);
    if (initialQuery.trim()) {
      void runSearch(initialQuery);
    }
    return () => window.clearTimeout(t);
  }, [initialQuery, runSearch]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(query);
  };

  const handlePlayResult = (item: MusicSearchResult) => {
    if (currentTrackId === item.id) {
      onTogglePlay();
      return;
    }
    const track: AudioTrack = {
      id: item.id,
      title: item.title,
      subtitle: item.album ? `${item.artist} · ${item.album}` : item.artist,
      kind: 'external',
      url: item.previewUrl,
      artworkUrl: item.artworkUrl,
    };
    onSelectTrack(track);
  };

  const matchingLocalTracks = query.trim()
    ? builtinTracks.filter(
        (t) =>
          t.title.toLowerCase().includes(query.trim().toLowerCase()) ||
          t.subtitle.toLowerCase().includes(query.trim().toLowerCase())
      )
    : builtinTracks;

  return (
    <div
      id="tv-modal-scope"
      role="dialog"
      aria-modal="true"
      aria-labelledby="music-search-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-6 backdrop-blur-md"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#101014]/95 p-8 shadow-2xl lg:p-10">
        {/* Header */}
        <div className="flex items-start justify-between gap-6 border-b border-white/10 pb-5">
          <div>
            <h2 id="music-search-title" className="font-display text-2xl font-semibold text-white sm:text-3xl">
              Search Music
            </h2>
            <p className="mt-1 text-base text-zinc-400">
              Search for any song, artist, or mood to play in the background.
            </p>
          </div>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            aria-label="Close music search"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-zinc-900 text-zinc-300 transition-colors hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
            <input
              ref={inputRef}
              type="text"
              data-tv-focusable="true"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search song, artist, movie soundtrack, or mood..."
              className="w-full rounded-xl border border-white/15 bg-zinc-950 py-3.5 pr-4 pl-12 text-base text-white placeholder:text-zinc-500 focus:border-amber-400"
            />
          </div>
          <button
            type="submit"
            data-tv-focusable="true"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 text-base font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
            <span>{loading ? 'Searching…' : 'Search'}</span>
          </button>
        </form>

        {/* Quick Mood / Genre Buttons */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {QUICK_SEARCH_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                setQuery(preset);
                void runSearch(preset);
              }}
              className="rounded-lg border border-white/10 bg-zinc-900/80 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-amber-400/50 hover:text-white whitespace-nowrap shrink-0"
            >
              {preset}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        {/* Results List */}
        <div className="mt-6 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-zinc-400">
              <Loader2 className="mb-3 h-8 w-8 animate-spin text-amber-400" />
              <p className="text-base">Searching music catalog…</p>
            </div>
          ) : results.length > 0 ? (
            results.map((item) => {
              const isCurrent = currentTrackId === item.id;
              const isActivePlaying = isCurrent && isPlaying;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => handlePlayResult(item)}
                  className={`flex w-full items-center justify-between gap-4 rounded-2xl border p-3.5 text-left transition-colors ${
                    isCurrent
                      ? 'border-amber-400/60 bg-amber-400/10'
                      : 'border-white/10 bg-zinc-950/75 hover:border-white/25 hover:bg-zinc-900/90'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-4">
                    {item.artworkUrl ? (
                      <img
                        src={item.artworkUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-14 w-14 shrink-0 rounded-xl object-cover bg-zinc-900"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-amber-400">
                        <Music className="h-6 w-6" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-display text-lg font-medium text-white truncate">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-sm text-zinc-400 truncate">
                        {item.artist}
                        {item.album ? (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{item.album}</span>
                          </>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="hidden sm:inline text-xs font-medium text-zinc-400">
                      {isActivePlaying ? 'Playing' : isCurrent ? 'Paused' : 'Play'}
                    </span>
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                        isCurrent ? 'bg-amber-400 text-zinc-950' : 'bg-white/10 text-white'
                      }`}
                    >
                      {isActivePlaying ? (
                        <Pause className="h-4 w-4 fill-current" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          ) : hasSearched ? (
            <div className="rounded-2xl border border-white/10 bg-zinc-950/70 px-6 py-12 text-center">
              <p className="font-display text-lg font-medium text-white">No online matches found</p>
              <p className="mt-1 text-sm text-zinc-400">
                Try another song title or artist name, or play one of your built-in ambient tracks below.
              </p>
            </div>
          ) : null}

          {/* Local / Built-in Library Matches */}
          {matchingLocalTracks.length > 0 && (
            <div className="pt-4">
              <p className="mb-2.5 text-xs font-medium text-zinc-400">
                Built-in &amp; Added Library
              </p>
              <div className="space-y-2">
                {matchingLocalTracks.map((track) => {
                  const isCurrent = currentTrackId === track.id;
                  const isActivePlaying = isCurrent && isPlaying;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        if (isCurrent) {
                          onTogglePlay();
                        } else {
                          onSelectTrack(track);
                        }
                      }}
                      className={`flex w-full items-center justify-between gap-4 rounded-2xl border p-3.5 text-left transition-colors ${
                        isCurrent
                          ? 'border-amber-400/60 bg-amber-400/10'
                          : 'border-white/10 bg-zinc-950/75 hover:border-white/25 hover:bg-zinc-900/90'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-amber-400">
                          <Music className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display text-base font-medium text-white truncate">
                            {track.title}
                          </p>
                          <p className="text-xs text-zinc-400 truncate">{track.subtitle}</p>
                        </div>
                      </div>

                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          isCurrent ? 'bg-amber-400 text-zinc-950' : 'bg-white/10 text-white'
                        }`}
                      >
                        {isActivePlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 fill-current" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
