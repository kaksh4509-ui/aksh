import { useCallback, useEffect, useMemo, useState } from 'react';
import { AudioUrlModal } from './components/AudioUrlModal';
import { GalleryGrid } from './components/GalleryGrid';
import { GooglePhotosModal } from './components/GooglePhotosModal';
import { MobilePairView } from './components/MobilePairView';
import { MusicDock } from './components/MusicDock';
import { MusicSearchModal } from './components/MusicSearchModal';
import { SettingsModal } from './components/SettingsModal';
import { SharedLinkModal } from './components/SharedLinkModal';
import { SlideshowViewer } from './components/SlideshowViewer';
import { TopBar } from './components/TopBar';
import { BUILTIN_AUDIO_TRACKS, SAMPLE_ALBUM_TITLE, SAMPLE_PHOTOS } from './data/sampleGallery';
import { useTvNavigation } from './hooks/useTvNavigation';
import { ActiveModal, AudioTrack, PhotoItem, SlideshowSettings } from './types/gallery';
import { ambientAudioEngine } from './utils/ambientAudioEngine';

const SETTINGS_STORAGE_KEY = 'kinoframe_settings_v1';

const DEFAULT_SETTINGS: SlideshowSettings = {
  duration: 10,
  transition: 'ken-burns',
  shuffle: false,
  showCaptions: true,
  autoPlayMusic: true,
  googleClientId: '',
};

function loadSavedSettings(): SlideshowSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SlideshowSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      duration: parsed.duration === 5 || parsed.duration === 10 || parsed.duration === 15 ? parsed.duration : 10,
      transition: parsed.transition === 'crossfade' || parsed.transition === 'ken-burns' ? parsed.transition : 'ken-burns',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const pairCode = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('pair');
  }, []);

  if (pairCode) {
    return <MobilePairView pairCode={pairCode} />;
  }

  return <KinoFrameTvApp />;
}

function KinoFrameTvApp() {
  const [albumTitle, setAlbumTitle] = useState<string>(SAMPLE_ALBUM_TITLE);
  const [photos, setPhotos] = useState<PhotoItem[]>(SAMPLE_PHOTOS);
  const [settings, setSettings] = useState<SlideshowSettings>(loadSavedSettings);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [slideshowIndex, setSlideshowIndex] = useState<number | null>(null);

  // Audio state
  const [tracks, setTracks] = useState<AudioTrack[]>(BUILTIN_AUDIO_TRACKS);
  const [currentTrackId, setCurrentTrackId] = useState<string>(BUILTIN_AUDIO_TRACKS[0].id);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.45);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [musicSearchQuery, setMusicSearchQuery] = useState('');

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) || tracks[0],
    [tracks, currentTrackId]
  );

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  // Wire audio engine error handler & volume sync
  useEffect(() => {
    ambientAudioEngine.setOnError((msg) => {
      setAudioError(msg);
      setIsMusicPlaying(false);
    });
  }, []);

  useEffect(() => {
    ambientAudioEngine.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    ambientAudioEngine.setMuted(isMuted);
  }, [isMuted]);

  // Main gallery TV D-pad navigation when no modal or slideshow is open
  useTvNavigation({
    scopeSelector: '#tv-main-scope',
    enabled: activeModal === 'none' && slideshowIndex === null,
  });

  const handleToggleMusic = useCallback(() => {
    setAudioError(null);
    if (isMusicPlaying) {
      ambientAudioEngine.pause();
      setIsMusicPlaying(false);
    } else {
      void ambientAudioEngine.play(currentTrack);
      setIsMusicPlaying(true);
    }
  }, [currentTrack, isMusicPlaying]);

  const switchTrackByOffset = useCallback(
    (offset: number) => {
      setAudioError(null);
      const idx = tracks.findIndex((t) => t.id === currentTrack.id);
      const nextIdx = (((idx === -1 ? 0 : idx) + offset) % tracks.length + tracks.length) % tracks.length;
      const nextTrack = tracks[nextIdx];
      setCurrentTrackId(nextTrack.id);
      if (isMusicPlaying) {
        void ambientAudioEngine.play(nextTrack);
      }
    },
    [currentTrack.id, isMusicPlaying, tracks]
  );

  const handleUploadAudioFile = useCallback((file: File) => {
    setAudioError(null);
    const objectUrl = URL.createObjectURL(file);
    const cleanTitle = file.name.replace(/\.[a-z0-9]+$/i, '');
    const newTrack: AudioTrack = {
      id: `local-${Date.now()}`,
      title: cleanTitle || 'Local Audio File',
      subtitle: 'Uploaded Local Audio',
      kind: 'external',
      url: objectUrl,
    };
    setTracks((prev) => [...prev, newTrack]);
    setCurrentTrackId(newTrack.id);
    setIsMusicPlaying(true);
    void ambientAudioEngine.play(newTrack);
  }, []);

  const handleAddAudioUrl = useCallback((url: string, title: string) => {
    setAudioError(null);
    const newTrack: AudioTrack = {
      id: `stream-${Date.now()}`,
      title,
      subtitle: 'Custom Audio URL',
      kind: 'external',
      url,
    };
    setTracks((prev) => [...prev, newTrack]);
    setCurrentTrackId(newTrack.id);
    setIsMusicPlaying(true);
    void ambientAudioEngine.play(newTrack);
  }, []);

  const handleSelectTrackFromSearch = useCallback((track: AudioTrack) => {
    setAudioError(null);
    setTracks((prev) => (prev.some((t) => t.id === track.id) ? prev : [...prev, track]));
    setCurrentTrackId(track.id);
    setIsMusicPlaying(true);
    void ambientAudioEngine.play(track);
  }, []);

  const handleOpenMusicSearch = useCallback((query: string) => {
    setMusicSearchQuery(query);
    setActiveModal('music-search');
  }, []);

  const startSlideshowAt = useCallback(
    (index: number) => {
      if (photos.length === 0) return;
      setSlideshowIndex(index);
      if (settings.autoPlayMusic && !isMusicPlaying) {
        setAudioError(null);
        setIsMusicPlaying(true);
        void ambientAudioEngine.play(currentTrack);
      }
    },
    [currentTrack, isMusicPlaying, photos.length, settings.autoPlayMusic]
  );

  const handleLoadSample = useCallback(() => {
    setAlbumTitle(SAMPLE_ALBUM_TITLE);
    setPhotos(SAMPLE_PHOTOS);
  }, []);

  const handleAlbumLoaded = useCallback((title: string, loadedPhotos: PhotoItem[]) => {
    setAlbumTitle(title);
    setPhotos(loadedPhotos);
  }, []);

  const scrollToGallery = useCallback(() => {
    setActiveModal('none');
    document.getElementById('gallery-section')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <div id="tv-main-scope" className="min-h-screen bg-[#050505] text-zinc-100">
      <TopBar
        activeModal={activeModal}
        hasPhotos={photos.length > 0}
        onScrollToGallery={scrollToGallery}
        onOpenModal={setActiveModal}
        onStartSlideshow={() => startSlideshowAt(0)}
      />

      <main>
        <GalleryGrid
          albumTitle={albumTitle}
          photos={photos}
          slideDuration={settings.duration}
          transitionMode={settings.transition}
          onSelectPhoto={startSlideshowAt}
          onLoadSample={handleLoadSample}
          onOpenModal={setActiveModal}
        />
      </main>

      <MusicDock
        tracks={tracks}
        currentTrack={currentTrack}
        isPlaying={isMusicPlaying}
        isMuted={isMuted}
        volume={volume}
        audioError={audioError}
        onTogglePlay={handleToggleMusic}
        onPrevTrack={() => switchTrackByOffset(-1)}
        onNextTrack={() => switchTrackByOffset(1)}
        onToggleMute={() => setIsMuted((m) => !m)}
        onVolumeChange={(v) => {
          setVolume(v);
          if (isMuted && v > 0) setIsMuted(false);
        }}
        onUploadFile={handleUploadAudioFile}
        onOpenAudioUrlModal={() => setActiveModal('audio-url')}
        onSearchMusic={handleOpenMusicSearch}
      />

      {activeModal === 'shared-link' && (
        <SharedLinkModal
          onClose={() => setActiveModal('none')}
          onAlbumLoaded={handleAlbumLoaded}
          onLoadSample={handleLoadSample}
        />
      )}

      {activeModal === 'google-photos' && (
        <GooglePhotosModal
          clientId={settings.googleClientId}
          onClose={() => setActiveModal('none')}
          onOpenSettings={() => setActiveModal('settings')}
          onPhotosImported={handleAlbumLoaded}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          onSave={setSettings}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'audio-url' && (
        <AudioUrlModal
          onClose={() => setActiveModal('none')}
          onAddAudioUrl={handleAddAudioUrl}
        />
      )}

      {activeModal === 'music-search' && (
        <MusicSearchModal
          initialQuery={musicSearchQuery}
          builtinTracks={tracks}
          currentTrackId={currentTrack.id}
          isPlaying={isMusicPlaying}
          onSelectTrack={handleSelectTrackFromSearch}
          onTogglePlay={handleToggleMusic}
          onClose={() => setActiveModal('none')}
        />
      )}

      {slideshowIndex !== null && photos.length > 0 && (
        <SlideshowViewer
          photos={photos}
          initialIndex={slideshowIndex}
          duration={settings.duration}
          transition={settings.transition}
          shuffle={settings.shuffle}
          showCaptions={settings.showCaptions}
          currentTrack={currentTrack}
          isMusicPlaying={isMusicPlaying}
          isMuted={isMuted}
          volume={volume}
          onToggleMusic={handleToggleMusic}
          onNextTrack={() => switchTrackByOffset(1)}
          onToggleMute={() => setIsMuted((m) => !m)}
          onVolumeChange={(v) => {
            setVolume(v);
            if (isMuted && v > 0) setIsMuted(false);
          }}
          onChangeDuration={(d) => setSettings((s) => ({ ...s, duration: d }))}
          onChangeTransition={(t) => setSettings((s) => ({ ...s, transition: t }))}
          onToggleShuffle={() => setSettings((s) => ({ ...s, shuffle: !s.shuffle }))}
          onClose={() => setSlideshowIndex(null)}
        />
      )}
    </div>
  );
}
