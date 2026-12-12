export interface PhotoItem {
  id: string;
  url: string;
  thumbnailUrl?: string;
  title: string;
  source: string;
  meta: string;
}

export type SlideDuration = 5 | 10 | 15;
export type TransitionMode = 'ken-burns' | 'crossfade';

export interface SlideshowSettings {
  duration: SlideDuration;
  transition: TransitionMode;
  shuffle: boolean;
  showCaptions: boolean;
  autoPlayMusic: boolean;
  googleClientId: string;
}

export interface AudioTrack {
  id: string;
  title: string;
  subtitle: string;
  kind: 'synth' | 'external';
  synthPreset?: 'midnight-lofi' | 'kyoto-rain' | 'horizon-drone';
  url?: string;
  artworkUrl?: string;
}

export type ActiveModal = 'none' | 'shared-link' | 'google-photos' | 'settings' | 'audio-url' | 'music-search';
