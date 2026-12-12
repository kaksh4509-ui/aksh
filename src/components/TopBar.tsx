import { Play } from 'lucide-react';
import { ActiveModal } from '../types/gallery';

interface TopBarProps {
  activeModal: ActiveModal;
  hasPhotos: boolean;
  onScrollToGallery: () => void;
  onOpenModal: (modal: ActiveModal) => void;
  onStartSlideshow: () => void;
}

export function TopBar({
  activeModal,
  hasPhotos,
  onScrollToGallery,
  onOpenModal,
  onStartSlideshow,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050505]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1680px] items-center justify-between gap-8 px-6 py-4 lg:px-12">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          data-tv-focusable="true"
          onClick={onScrollToGallery}
          className="font-display text-2xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0 rounded-lg px-2 py-1 transition-colors hover:text-amber-400"
        >
          For You Anu
        </button>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav className="hidden sm:flex items-center gap-4 lg:gap-8 text-sm lg:text-base font-medium text-zinc-300">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onScrollToGallery}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 transition-colors hover:text-white ${
              activeModal === 'none' ? 'text-white underline decoration-amber-400 decoration-2 underline-offset-8' : ''
            }`}
          >
            Gallery
          </button>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => onOpenModal('shared-link')}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 transition-colors hover:text-white ${
              activeModal === 'shared-link' ? 'text-amber-400 underline decoration-amber-400 decoration-2 underline-offset-8' : ''
            }`}
          >
            Shared Link
          </button>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => onOpenModal('google-photos')}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 transition-colors hover:text-white ${
              activeModal === 'google-photos' ? 'text-amber-400 underline decoration-amber-400 decoration-2 underline-offset-8' : ''
            }`}
          >
            Google Photos
          </button>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => onOpenModal('settings')}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 transition-colors hover:text-white ${
              activeModal === 'settings' ? 'text-amber-400 underline decoration-amber-400 decoration-2 underline-offset-8' : ''
            }`}
          >
            Settings
          </button>
        </nav>

        {/* Zone 3: Primary action & top-right signature */}
        <div className="flex items-center gap-5 shrink-0">
          <button
            type="button"
            data-tv-focusable="true"
            disabled={!hasPhotos}
            onClick={onStartSlideshow}
            className="inline-flex items-center gap-2.5 rounded-xl bg-amber-400 px-5 py-2.5 text-base font-semibold text-zinc-950 transition-all duration-150 hover:bg-amber-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Start Slideshow</span>
          </button>
          <span className="font-display text-sm font-semibold tracking-wide text-zinc-200 whitespace-nowrap shrink-0">
            Aksh Pro Player
          </span>
        </div>
      </div>
    </header>
  );
}
