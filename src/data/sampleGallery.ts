import { AudioTrack, PhotoItem } from '../types/gallery';

export const SAMPLE_ALBUM_TITLE = 'Curated Horizon Collection';

export const SAMPLE_PHOTOS: PhotoItem[] = [
  {
    id: 'sample-1',
    url: '/src/assets/images/photo_alpine_twilight_1797086187009.jpg',
    thumbnailUrl: '/src/assets/images/photo_alpine_twilight_1797086187009.jpg',
    title: 'Dolomites Alpenglow Ridge',
    source: 'Sample Collection',
    meta: 'Seceda, Italy · 24mm f/8 · 16:9',
  },
  {
    id: 'sample-2',
    url: '/src/assets/images/photo_tokyo_rain_1797086184654.jpg',
    thumbnailUrl: '/src/assets/images/photo_tokyo_rain_1797086184654.jpg',
    title: 'Lantern Reflections After Rain',
    source: 'Sample Collection',
    meta: 'Tokyo, Japan · 35mm f/2 · 16:9',
  },
  {
    id: 'sample-3',
    url: '/src/assets/images/photo_nordic_fjord_1797086184260.jpg',
    thumbnailUrl: '/src/assets/images/photo_nordic_fjord_1797086184260.jpg',
    title: 'Still Water & Basalt Mist',
    source: 'Sample Collection',
    meta: 'Aurlandsfjord, Norway · 50mm f/5.6 · 16:9',
  },
  {
    id: 'sample-4',
    url: '/src/assets/images/photo_sahara_dunes_1797086186670.jpg',
    thumbnailUrl: '/src/assets/images/photo_sahara_dunes_1797086186670.jpg',
    title: 'Ochre Ridge Shadow Line',
    source: 'Sample Collection',
    meta: 'Namib Desert · 70mm f/11 · 16:9',
  },
  {
    id: 'sample-5',
    url: '/src/assets/images/photo_brutalist_museum_1797086184382.jpg',
    thumbnailUrl: '/src/assets/images/photo_brutalist_museum_1797086184382.jpg',
    title: 'Skylight Concrete Atrium',
    source: 'Sample Collection',
    meta: 'Basel, Switzerland · 21mm f/6.3 · 16:9',
  },
  {
    id: 'sample-6',
    url: '/src/assets/images/photo_coastal_cliff_1797086185310.jpg',
    thumbnailUrl: '/src/assets/images/photo_coastal_cliff_1797086185310.jpg',
    title: 'Atlantic Silk Tide at Blue Hour',
    source: 'Sample Collection',
    meta: 'Reynisfjara, Iceland · 35mm 4s · 16:9',
  },
];

export const BUILTIN_AUDIO_TRACKS: AudioTrack[] = [
  {
    id: 'track-midnight-lofi',
    title: 'Midnight OLED Drift',
    subtitle: 'Built-in Lo-Fi Rhodes · 72 BPM',
    kind: 'synth',
    synthPreset: 'midnight-lofi',
  },
  {
    id: 'track-kyoto-rain',
    title: 'Kyoto Rain Glass',
    subtitle: 'Built-in Ambient Pad · 64 BPM',
    kind: 'synth',
    synthPreset: 'kyoto-rain',
  },
  {
    id: 'track-horizon-drone',
    title: 'Horizon Slow Motion',
    subtitle: 'Built-in Analog Shimmer · 56 BPM',
    kind: 'synth',
    synthPreset: 'horizon-drone',
  },
];
