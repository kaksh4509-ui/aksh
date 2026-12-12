import { useState } from 'react';
import { Image as ImageIcon, Link2, Sparkles, UserCheck } from 'lucide-react';
import { ActiveModal, PhotoItem, SlideDuration, TransitionMode } from '../types/gallery';

interface GalleryGridProps {
  albumTitle: string;
  photos: PhotoItem[];
  slideDuration: SlideDuration;
  transitionMode: TransitionMode;
  onSelectPhoto: (index: number) => void;
  onLoadSample: () => void;
  onOpenModal: (modal: ActiveModal) => void;
}

function PhotoCard({
  photo,
  index,
  onSelect,
}: {
  photo: PhotoItem;
  index: number;
  onSelect: (index: number) => void;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <button
      type="button"
      data-tv-focusable="true"
      onClick={() => onSelect(index)}
      className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 text-left transition-transform duration-200 ease-out hover:scale-[1.03] focus-visible:scale-[1.03]"
    >
      {!failed ? (
        <img
          src={photo.thumbnailUrl || photo.url}
          alt={photo.title}
          referrerPolicy="no-referrer"
          loading={index < 8 ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 group-focus-visible:scale-105"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black p-6 text-center">
          <ImageIcon className="h-8 w-8 text-zinc-500" />
          <span className="text-sm font-medium text-zinc-300 line-clamp-1">{photo.title}</span>
        </div>
      )}

      {/* Measured contrast scrim for 10-foot legibility */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent opacity-85 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100" />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5">
        <p className="font-display text-lg font-medium tracking-tight text-white line-clamp-1">
          {photo.title}
        </p>
        <div className="mt-1 flex items-center gap-2 text-xs text-zinc-300 tabular-nums">
          <span className="font-mono text-amber-400">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{photo.meta}</span>
        </div>
      </div>
    </button>
  );
}

export function GalleryGrid({
  albumTitle,
  photos,
  slideDuration,
  transitionMode,
  onSelectPhoto,
  onLoadSample,
  onOpenModal,
}: GalleryGridProps) {
  return (
    <section id="gallery-section" className="mx-auto max-w-[1680px] px-6 pt-10 pb-36 lg:px-12">
      {/* Home Page Hero Title & Album Overview */}
      <div className="mb-10 flex flex-col gap-6 border-b border-white/10 pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-4">
          <h1 className="font-display text-5xl font-bold tracking-tight text-white sm:text-6xl lg:text-7xl [text-wrap:balance]">
            For You Anu
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-base text-zinc-400 tabular-nums">
            <span className="font-medium text-amber-400">{albumTitle}</span>
            <span aria-hidden="true">·</span>
            <span>{photos.length} {photos.length === 1 ? 'Photograph' : 'Photographs'}</span>
            <span aria-hidden="true">·</span>
            <span>{transitionMode === 'ken-burns' ? 'Ken Burns Motion' : 'Smooth Crossfade'}</span>
            <span aria-hidden="true">·</span>
            <span>{slideDuration}s Interval</span>
          </div>
        </div>

        {/* Source Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => onOpenModal('shared-link')}
            className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-zinc-900/90 px-4 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:border-white/30 hover:bg-zinc-800 whitespace-nowrap shrink-0"
          >
            <Link2 className="h-4 w-4 text-amber-400" />
            <span>Paste Link or QR</span>
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => onOpenModal('google-photos')}
            className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-zinc-900/90 px-4 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:border-white/30 hover:bg-zinc-800 whitespace-nowrap shrink-0"
          >
            <UserCheck className="h-4 w-4 text-amber-400" />
            <span>Sign in with Google</span>
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={onLoadSample}
            className="inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-zinc-900/90 px-4 py-2.5 text-sm font-medium text-zinc-100 transition-colors hover:border-white/30 hover:bg-zinc-800 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span>Load Sample Demo Gallery</span>
          </button>
        </div>
      </div>

      {/* 4-Column TV Responsive Grid */}
      {photos.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {photos.map((photo, index) => (
            <PhotoCard key={photo.id} photo={photo} index={index} onSelect={onSelectPhoto} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-zinc-950/70 px-8 py-24 text-center">
          <ImageIcon className="mb-4 h-12 w-12 text-zinc-600" />
          <h2 className="font-display text-2xl font-medium text-white">No photos loaded yet</h2>
          <p className="mt-2 max-w-lg text-base text-zinc-400">
            Paste a public Google Photos shared album link, sign in with your Google Photos library, or load the sample gallery.
          </p>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onLoadSample}
            className="mt-8 inline-flex items-center gap-2.5 rounded-xl bg-amber-400 px-6 py-3 text-base font-semibold text-zinc-950 transition-colors hover:bg-amber-300"
          >
            <Sparkles className="h-4 w-4" />
            <span>Load Sample Demo Gallery</span>
          </button>
        </div>
      )}
    </section>
  );
}
