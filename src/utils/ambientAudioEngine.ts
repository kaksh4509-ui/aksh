import { AudioTrack } from '../types/gallery';

/**
 * Polyphonic Web Audio ambient/lo-fi synthesizer + HTMLAudioElement wrapper.
 * Ensures the 3 built-in ambient tracks always play reliably offline or in sandboxes,
 * while also supporting user-uploaded MP3/audio files or pasted stream URLs.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  private schedulerId: number | null = null;
  private stepIndex = 0;

  private audioElement: HTMLAudioElement | null = null;
  private isPlaying = false;
  private volume = 0.45;
  private muted = false;
  private currentTrack: AudioTrack | null = null;
  private onErrorCallback: ((message: string) => void) | null = null;

  public setOnError(cb: (message: string) => void) {
    this.onErrorCallback = cb;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = 1850;
      this.filterNode.Q.value = 0.65;

      this.delayNode = this.ctx.createDelay(1.5);
      this.delayNode.delayTime.value = 0.38;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.36;

      this.filterNode.connect(this.masterGain);
      this.filterNode.connect(this.delayNode);
      this.delayNode.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      this.delayNode.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private startVinylOrRainBed(preset: 'midnight-lofi' | 'kyoto-rain' | 'horizon-drone') {
    this.stopNoiseBed();
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      const crackle = preset === 'midnight-lofi' && Math.random() < 0.0005 ? (Math.random() - 0.5) * 0.35 : 0;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.04 + crackle;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = preset === 'kyoto-rain' ? 1400 : 700;
    noiseFilter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = preset === 'kyoto-rain' ? 0.14 : preset === 'midnight-lofi' ? 0.08 : 0.05;

    noise.connect(noiseFilter);
    noiseFilter.connect(gain);
    gain.connect(this.masterGain);
    noise.start();

    this.noiseNode = noise;
    this.noiseGain = gain;
  }

  private stopNoiseBed() {
    if (this.noiseNode) {
      try {
        this.noiseNode.stop();
        this.noiseNode.disconnect();
      } catch {
        // ignore already stopped
      }
      this.noiseNode = null;
    }
    if (this.noiseGain) {
      this.noiseGain.disconnect();
      this.noiseGain = null;
    }
  }

  private playSynthVoice(
    freq: number,
    durationSec: number,
    peakGain: number,
    wave: OscillatorType,
    attackSec = 0.08,
    detuneCents = 0
  ) {
    if (!this.ctx || !this.filterNode) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const voiceGain = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    if (detuneCents !== 0) {
      osc.detune.setValueAtTime(detuneCents, now);
    }

    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(peakGain, now + attackSec);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(voiceGain);
    voiceGain.connect(this.filterNode);

    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  private triggerStep(preset: 'midnight-lofi' | 'kyoto-rain' | 'horizon-drone') {
    if (!this.isPlaying) return;

    if (preset === 'midnight-lofi') {
      // Fmaj9 -> Em7 -> Dm9 -> Cmaj9 warm lo-fi electric piano progression
      const chords = [
        [174.61, 220.0, 261.63, 329.63, 392.0],
        [164.81, 196.0, 246.94, 293.66, 392.0],
        [146.83, 174.61, 220.0, 261.63, 329.63],
        [130.81, 164.81, 196.0, 246.94, 293.66],
      ];
      const bass = [87.31, 82.41, 73.42, 65.41];
      const chordIdx = this.stepIndex % chords.length;
      const chord = chords[chordIdx];

      // Warm bass note
      this.playSynthVoice(bass[chordIdx], 3.1, 0.16, 'sine', 0.06);
      // Staggered Rhodes-like keys
      chord.forEach((note, idx) => {
        window.setTimeout(() => {
          if (!this.isPlaying) return;
          this.playSynthVoice(note, 2.7, 0.055, 'triangle', 0.04, idx % 2 === 0 ? -4 : 4);
        }, idx * 75);
      });

      // Gentle upper bell melody on alternate bars
      const melodyNotes = [523.25, 659.25, 587.33, 440.0, 392.0, 523.25];
      const melNote = melodyNotes[this.stepIndex % melodyNotes.length];
      window.setTimeout(() => {
        if (!this.isPlaying) return;
        this.playSynthVoice(melNote, 1.4, 0.032, 'sine', 0.03);
      }, 1550);
    } else if (preset === 'kyoto-rain') {
      // Japanese suspended pentatonic ambient pads
      const pads = [
        [146.83, 220.0, 293.66, 440.0],
        [130.81, 196.0, 261.63, 392.0],
        [116.54, 174.61, 261.63, 349.23],
        [130.81, 196.0, 293.66, 392.0],
      ];
      const idx = this.stepIndex % pads.length;
      pads[idx].forEach((freq) => {
        this.playSynthVoice(freq, 4.4, 0.048, 'sine', 0.9, -6);
        this.playSynthVoice(freq, 4.4, 0.035, 'triangle', 1.0, 6);
      });

      const kotoChimes = [587.33, 659.25, 783.99, 880.0, 523.25];
      const chime = kotoChimes[(this.stepIndex * 2) % kotoChimes.length];
      window.setTimeout(() => {
        if (!this.isPlaying) return;
        this.playSynthVoice(chime, 2.2, 0.03, 'sine', 0.02);
      }, 1200);
    } else {
      // Horizon Slow Motion: deep cinematic analog harmonic drone
      const drones = [
        [65.41, 130.81, 196.0, 293.66],
        [55.0, 110.0, 164.81, 246.94],
        [58.27, 116.54, 174.61, 261.63],
        [49.0, 98.0, 146.83, 220.0],
      ];
      const idx = this.stepIndex % drones.length;
      drones[idx].forEach((freq, i) => {
        this.playSynthVoice(freq, 5.2, i === 0 ? 0.14 : 0.045, i === 0 ? 'sine' : 'sawtooth', 1.3, i % 2 === 0 ? -5 : 5);
      });
    }

    this.stepIndex += 1;
  }

  private stopSynth() {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.stopNoiseBed();
  }

  private stopExternalAudio() {
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement.removeAttribute('src');
      this.audioElement.load();
    }
  }

  public async play(track: AudioTrack) {
    this.currentTrack = track;
    this.isPlaying = true;
    this.stopSynth();
    this.stopExternalAudio();

    if (track.kind === 'synth') {
      const preset = track.synthPreset || 'midnight-lofi';
      this.ensureContext();
      if (this.filterNode && this.ctx) {
        const targetFreq = preset === 'horizon-drone' ? 950 : preset === 'kyoto-rain' ? 2100 : 1750;
        this.filterNode.frequency.setValueAtTime(targetFreq, this.ctx.currentTime);
      }
      this.startVinylOrRainBed(preset);
      this.stepIndex = 0;
      this.triggerStep(preset);
      const intervalMs = preset === 'midnight-lofi' ? 3200 : preset === 'kyoto-rain' ? 3800 : 4400;
      this.schedulerId = window.setInterval(() => {
        this.triggerStep(preset);
      }, intervalMs);
    } else if (track.kind === 'external' && track.url) {
      if (!this.audioElement) {
        this.audioElement = new Audio();
        this.audioElement.loop = true;
        this.audioElement.addEventListener('error', () => {
          this.isPlaying = false;
          this.onErrorCallback?.('Unable to play that audio source. Check the file format or stream URL.');
        });
      }
      this.audioElement.src = track.url;
      this.audioElement.volume = this.muted ? 0 : this.volume;
      try {
        await this.audioElement.play();
      } catch {
        this.isPlaying = false;
        this.onErrorCallback?.('Playback was blocked or the audio URL could not be loaded.');
      }
    }
  }

  public pause() {
    this.isPlaying = false;
    this.stopSynth();
    if (this.audioElement) {
      this.audioElement.pause();
    }
  }

  public setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    const effective = this.muted ? 0 : this.volume;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.04);
    }
    if (this.audioElement) {
      this.audioElement.volume = effective;
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    const effective = this.muted ? 0 : this.volume;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.04);
    }
    if (this.audioElement) {
      this.audioElement.volume = effective;
    }
  }

  public getCurrentTrack(): AudioTrack | null {
    return this.currentTrack;
  }
}

export const ambientAudioEngine = new AmbientAudioEngine();
