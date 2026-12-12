import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Shuffle,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { focusTvElement, useTvNavigation } from '../hooks/useTvNavigation';
import { AudioTrack, PhotoItem, SlideDuration, TransitionMode } from '../types/gallery';

interface SlideshowViewerProps {
  photos: PhotoItem[];
  initialIndex: number;
  duration: SlideDuration;
  transition: TransitionMode;
  shuffle: boolean;
  showCaptions: boolean;
  // Audio controls
  currentTrack: AudioTrack;
  isMusicPlaying: boolean;
  isMuted: boolean;
  volume: number;
  onToggleMusic: () => void;
  onNextTrack: () => void;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  // Slideshow state callbacks
  onChangeDuration: (d: SlideDuration) => void;
  onChangeTransition: (t: TransitionMode) => void;
  onToggleShuffle: () => void;
  onClose: () => void;
}

export function SlideshowViewer({
  photos,
  initialIndex,
  duration,
  transition,
  shuffle,
  showCaptions,
  currentTrack,
  isMusicPlaying,
  isMuted,
  volume,
  onToggleMusic,
  onNextTrack,
  onToggleMute,
  onVolumeChange,
  onChangeDuration,
  onChangeTransition,
  onToggleShuffle,
  onClose,
}: SlideshowViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const [slideKey, setSlideKey] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [hudVisible, setHudVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const playBtnRef = useRef<HTMLButtonElement | null>(null);
  const hudTimerRef = useRef<number | null>(null);

  const wakeHud = useCallback(() => {
    setHudVisible(true);
    if (hudTimerRef.current !== null) {
      window.clearTimeout(hudTimerRef.current);
    }
    hudTimerRef.current = window.setTimeout(() => {
      setHudVisible(false);
    }, 3000);
  }, []);

  // Wake HUD on mount and clean up timer
  useEffect(() => {
    wakeHud();
    return () => {
      if (hudTimerRef.current !== null) {
        window.clearTimeout(hudTimerRef.current);
      }
    };
  }, [wakeHud]);

  // Attempt native Fullscreen API when entering slideshow (gracefully ignored if blocked)
  useEffect(() => {
    const el = containerRef.current;
    if (el && document.fullscreenEnabled && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {
        // Fallback: fixed inset-0 fills 100vw x 100vh cleanly even if iframe restricts fullscreen
      });
    }

    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (document.fullscreenEnabled) {
      el.requestFullscreen().catch(() => {});
    }
  }, []);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      if (photos.length === 0) return;
      const wrapped = ((nextIdx % photos.length) + photos.length) % photos.length;
      if (wrapped === currentIndex && photos.length > 1) return;
      setPreviousIndex(currentIndex);
      setCurrentIndex(wrapped);
      setSlideKey((k) => k + 1);
    },
    [currentIndex, photos.length]
  );

  const handleNext = useCallback(() => {
    if (photos.length <= 1) return;
    if (shuffle) {
      let rand = Math.floor(Math.random() * photos.length);
      if (rand === currentIndex) {
        rand = (currentIndex + 1) % photos.length;
      }
      goToSlide(rand);
    } else {
      goToSlide(currentIndex + 1);
    }
  }, [currentIndex, goToSlide, photos.length, shuffle]);

  const handlePrev = useCallback(() => {
    if (photos.length <= 1) return;
    goToSlide(currentIndex - 1);
  }, [currentIndex, goToSlide, photos.length]);

  // Auto-advance timer
  useEffect(() => {
    if (!isPlaying || photos.length <= 1) return;
    const timer = window.setInterval(() => {
      handleNext();
    }, duration * 1000);
    return () => window.clearInterval(timer);
  }, [duration, handleNext, isPlaying, photos.length]);

  // Spacebar / MediaPlayPause shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'MediaPlayPause') {
        e.preventDefault();
        setIsPlaying((p) => !p);
        wakeHud();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [wakeHud]);

  const interceptArrow = useCallback(
    (dir: 'up' | 'down' | 'left' | 'right') => {
      if (!hudVisible) {
        wakeHud();
        if (dir === 'left') {
          handlePrev();
          return true;
        }
        if (dir === 'right') {
          handleNext();
          return true;
        }
        if (dir === 'up' || dir === 'down') {
          window.setTimeout(() => focusTvElement(playBtnRef.current), 40);
          return true;
        }
      }
      return false;
    },
    [handleNext, handlePrev, hudVisible, wakeHud]
  );

  useTvNavigation({
    scopeSelector: '#tv-slideshow-scope',
    enabled: true,
    onBack: onClose,
    onActivity: wakeHud,
    interceptArrow,
  });

  const currentPhoto = photos[currentIndex];
  const prevPhoto = previousIndex !== null ? photos[previousIndex] : null;
  const kenBurnsClass = transition === 'ken-burns' ? `ken-burns-${slideKey % 4}` : '';

  return (
    <div
      id="tv-slideshow-scope"
      ref={containerRef}
      onMouseMove={wakeHud}
      onClick={wakeHud}
      className={`fixed inset-0 z-50 overflow-hidden bg-black select-none ${
        hudVisible ? 'cursor-default' : 'cursor-none'
      }`}
      style={{ '--slide-duration': `${duration + 1.2}s` } as React.CSSProperties}
    >
      {/* Previous Slide Layer (Crossfade base) */}
      {prevPhoto && prevPhoto.id !== currentPhoto?.id && (
        <div key={`prev-${previousIndex}-${slideKey - 1}`} className="absolute inset-0">
          <img
            src={prevPhoto.url}
            alt={prevPhoto.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain sm:object-cover"
          />
        </div>
      )}

      {/* Active Slide Layer */}
      {currentPhoto && (
        <div
          key={`curr-${currentPhoto.id}-${slideKey}`}
          className="absolute inset-0 animate-[fadeIn_900ms_ease-out_forwards]"
          style={{
            animationName: 'slideshowFadeIn',
            animationDuration: '950ms',
            animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            animationFillMode: 'forwards',
          }}
        >
          <img
            src={currentPhoto.url}
            alt={currentPhoto.title}
            referrerPolicy="no-referrer"
            className={`h-full w-full object-contain sm:object-cover will-change-transform ${kenBurnsClass}`}
          />
        </div>
      )}

      {/* Keyframe inline style only for crossfade opacity */}
      <style>{`
        @keyframes slideshowFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>

      {/* Subtle bottom gradient scrim when HUD or caption is visible */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/90 via-black/45 to-transparent transition-opacity duration-500 ${
          hudVisible || showCaptions ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/75 to-transparent transition-opacity duration-500 ${
          hudVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Top HUD Bar */}
      <div
        className={`absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-6 px-8 py-6 transition-all duration-300 lg:px-12 ${
          hudVisible ? 'opacity-100 translate-y-0' : 'pointer-events-none opacity-0 -translate-y-3'
        }`}
      >
        <div className="flex items-center gap-4 text-base text-zinc-200 tabular-nums">
          <span className="font-mono text-lg font-semibold text-amber-400">
            {String(currentIndex + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
          </span>
          <span aria-hidden="true" className="text-zinc-500">·</span>
          <span className="font-medium text-white truncate max-w-md">{currentPhoto?.title}</span>
        </div>

        <div className="flex items-center gap-3">
          {/* Duration Selector */}
          <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-black/60 p-1 backdrop-blur-xl">
            {([5, 10, 15] as SlideDuration[]).map((sec) => (
              <button
                key={sec}
                type="button"
                data-tv-focusable="true"
                onClick={() => onChangeDuration(sec)}
                className={`rounded-lg px-3 py-1.5 font-mono text-sm font-medium transition-colors tabular-nums ${
                  duration === sec
                    ? 'bg-amber-400 text-zinc-950'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => onChangeTransition(transition === 'ken-burns' ? 'crossfade' : 'ken-burns')}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-black/60 px-4 text-sm font-medium text-zinc-100 backdrop-blur-xl transition-colors hover:border-white/30 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span>{transition === 'ken-burns' ? 'Ken Burns' : 'Crossfade'}</span>
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-black/60 text-zinc-100 backdrop-blur-xl transition-colors hover:border-white/30"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            aria-label="Exit slideshow"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-black/70 px-4 text-sm font-medium text-white backdrop-blur-xl transition-colors hover:border-white/35 whitespace-nowrap shrink-0"
          >
            <X className="h-4 w-4" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {/* Persistent Quiet Caption (when HUD is hidden & showCaptions enabled) */}
      {showCaptions && currentPhoto && !hudVisible && (
        <div className="pointer-events-none absolute bottom-8 left-8 z-10 lg:left-12">
          <p className="font-display text-2xl font-medium tracking-tight text-white/95 drop-shadow">
            {currentPhoto.title}
          </p>
          <p className="mt-1 text-sm text-zinc-300/90 drop-shadow">
            {currentPhoto.meta}
          </p>
        </div>
      )}

      {/* Bottom Interactive HUD */}
      <div
        className={`absolute inset-x-0 bottom-0 z-10 px-8 pb-7 transition-all duration-300 lg:px-12 ${
          hudVisible ? 'opacity-100 translate-y-0' : 'pointer-events-none opacity-0 translate-y-4'
        }`}
      >
        {/* Caption row */}
        {showCaptions && currentPhoto && (
          <div className="mb-4">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {currentPhoto.title}
            </h2>
            <p className="mt-1 text-sm text-zinc-300">
              {currentPhoto.source}
              <span aria-hidden="true"> · </span>
              {currentPhoto.meta}
            </p>
          </div>
        )}

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#0c0c10]/80 px-5 py-3.5 backdrop-blur-2xl">
          {/* Slide Playback Controls */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={handlePrev}
              aria-label="Previous slide"
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-zinc-900/80 text-white transition-colors hover:bg-zinc-800"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              ref={playBtnRef}
              type="button"
              data-tv-focusable="true"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
              className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-amber-400 px-6 text-base font-semibold text-zinc-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
            >
              {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            <button
              type="button"
              data-tv-focusable="true"
              onClick={handleNext}
              aria-label="Next slide"
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-zinc-900/80 text-white transition-colors hover:bg-zinc-800"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <button
              type="button"
              data-tv-focusable="true"
              onClick={onToggleShuffle}
              aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
              className={`inline-flex h-12 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                shuffle
                  ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                  : 'border-white/15 bg-zinc-900/80 text-zinc-300 hover:text-white'
              }`}
            >
              <Shuffle className="h-4 w-4" />
              <span>Shuffle</span>
            </button>
          </div>

          {/* Integrated Ambient Audio HUD Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={onToggleMusic}
              className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                isMusicPlaying
                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                  : 'border-white/15 bg-zinc-900/80 text-zinc-200 hover:text-white'
              }`}
            >
              <Music className="h-4 w-4" />
              <span className="max-w-[160px] truncate">{currentTrack.title}</span>
              <span className="text-xs opacity-80">{isMusicPlaying ? 'Playing' : 'Paused'}</span>
            </button>

            <button
              type="button"
              data-tv-focusable="true"
              onClick={onNextTrack}
              aria-label="Next music track"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-zinc-900/80 text-zinc-200 transition-colors hover:text-white"
            >
              <SkipForward className="h-4 w-4" />
            </button>

            <button
              type="button"
              data-tv-focusable="true"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute music' : 'Mute music'}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-zinc-900/80 text-zinc-200 transition-colors hover:text-white"
            >
              {isMuted || volume === 0 ? <VolumeX className="h-4 w-4 text-zinc-400" /> : <Volume2 className="h-4 w-4 text-amber-400" />}
            </button>

            <input
              type="range"
              data-tv-focusable="true"
              min={0}
              max={100}
              value={isMuted ? 0 : Math.round(volume * 100)}
              onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
              aria-label="Slideshow music volume"
              className="tv-slider hidden w-24 sm:block"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
