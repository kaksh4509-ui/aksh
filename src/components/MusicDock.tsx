import { FormEvent, useRef, useState } from 'react';
import {
  Link2,
  Music,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AudioTrack } from '../types/gallery';

interface MusicDockProps {
  tracks: AudioTrack[];
  currentTrack: AudioTrack;
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  audioError: string | null;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onToggleMute: () => void;
  onVolumeChange: (val: number) => void;
  onUploadFile: (file: File) => void;
  onOpenAudioUrlModal: () => void;
  onSearchMusic: (query: string) => void;
}

export function MusicDock({
  tracks,
  currentTrack,
  isPlaying,
  isMuted,
  volume,
  audioError,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onToggleMute,
  onVolumeChange,
  onUploadFile,
  onOpenAudioUrlModal,
  onSearchMusic,
}: MusicDockProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const trackIndex = Math.max(
    0,
    tracks.findIndex((t) => t.id === currentTrack.id)
  );

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchMusic(searchInput.trim());
  };

  return (
    <aside
      aria-label="Background Music Player"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#0b0b0f]/92 backdrop-blur-2xl"
    >
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-4 px-6 py-3.5 lg:px-12">
        {/* Track Info */}
        <div className="flex min-w-0 items-center gap-3.5 max-w-xs">
          {currentTrack.artworkUrl ? (
            <img
              src={currentTrack.artworkUrl}
              alt={currentTrack.title}
              referrerPolicy="no-referrer"
              className="h-11 w-11 shrink-0 rounded-xl border border-white/10 object-cover bg-zinc-900"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-amber-400">
              <Music className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <p className="font-display text-base font-medium text-white truncate">
              {currentTrack.title}
            </p>
            <p className="text-xs text-zinc-400 truncate tabular-nums">
              {audioError ? (
                <span className="text-rose-400">{audioError}</span>
              ) : (
                <>
                  Track {trackIndex + 1}/{tracks.length}
                  <span aria-hidden="true"> · </span>
                  {currentTrack.subtitle}
                </>
              )}
            </p>
          </div>
        </div>

        {/* Music Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-1 min-w-[240px] max-w-md items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              data-tv-focusable="true"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search any song or artist..."
              aria-label="Search any music"
              className="h-11 w-full rounded-xl border border-white/15 bg-zinc-950/90 pr-3 pl-10 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400"
            />
          </div>
          <button
            type="submit"
            data-tv-focusable="true"
            className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-amber-400 px-4 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </button>
        </form>

        {/* Transport Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onPrevTrack}
            aria-label="Previous music track"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-zinc-900/90 text-zinc-200 transition-colors hover:border-white/25 hover:text-white"
          >
            <SkipBack className="h-4 w-4" />
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause background music' : 'Play background music'}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-medium text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
          >
            {isPlaying ? <Pause className="h-4 w-4 text-amber-400" /> : <Play className="h-4 w-4 text-amber-400 fill-current" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={onNextTrack}
            aria-label="Next music track"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-zinc-900/90 text-zinc-200 transition-colors hover:border-white/25 hover:text-white"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        {/* Volume & Custom Audio Upload/URL */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute music' : 'Mute music'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-zinc-900/90 text-zinc-200 transition-colors hover:border-white/25 hover:text-white"
          >
            {isMuted || volume === 0 ? <VolumeX className="h-4 w-4 text-zinc-400" /> : <Volume2 className="h-4 w-4 text-amber-400" />}
          </button>

          <div className="hidden xl:flex items-center gap-2.5">
            <input
              type="range"
              data-tv-focusable="true"
              min={0}
              max={100}
              value={isMuted ? 0 : Math.round(volume * 100)}
              onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
              aria-label="Background music volume"
              className="tv-slider w-24"
            />
            <span className="w-9 text-right font-mono text-xs text-zinc-400 tabular-nums">
              {isMuted ? '0%' : `${Math.round(volume * 100)}%`}
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUploadFile(file);
              }
              e.target.value = '';
            }}
          />

          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => fileInputRef.current?.click()}
            title="Upload local audio file"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-zinc-900/90 px-3 text-sm font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap shrink-0"
          >
            <Upload className="h-4 w-4 text-amber-400" />
            <span className="hidden 2xl:inline">Upload</span>
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={onOpenAudioUrlModal}
            title="Paste audio URL"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-zinc-900/90 px-3 text-sm font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap shrink-0"
          >
            <Link2 className="h-4 w-4 text-amber-400" />
            <span className="hidden 2xl:inline">URL</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
