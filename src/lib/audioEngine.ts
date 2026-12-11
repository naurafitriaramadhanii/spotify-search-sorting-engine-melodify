import type { Song } from "@/types/music";

/**
 * Feature-Driven Ambient Vibe Synthesizer (Web Audio API Fallback)
 * ----------------------------------------------------------------
 * Spotify periodically rotates legacy `p.scdn.co` preview MP3 links.
 * When a track's real MP3 preview loads, the HTMLAudioElement plays it directly.
 * If a track has no preview URL or Spotify CDN returns 404/network error,
 * this synthesizer generates a musical 30-second harmonic arpeggio loop whose
 * scale (major vs minor), tempo, brightness, and warmth are derived directly
 * from the song's real Spotify audio features (`valence`, `energy`, `danceability`,
 * `acousticness`) — ensuring the sticky audio player & Graph transitions ALWAYS work.
 */
export class VibeSynthEngine {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private stepTimer: ReturnType<typeof setInterval> | null = null;
  private progressTimer: ReturnType<typeof setInterval> | null = null;
  private isPlaying = false;
  private currentTime = 0;
  private readonly duration = 30;
  private volume = 0.7;
  private stepIndex = 0;
  private activeSong: Song | null = null;
  private onProgress?: (current: number, duration: number) => void;
  private onEnded?: () => void;

  public configure(callbacks: {
    onProgress?: (current: number, duration: number) => void;
    onEnded?: () => void;
  }): void {
    this.onProgress = callbacks.onProgress;
    this.onEnded = callbacks.onEnded;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(this.volume * 0.18, this.ctx.currentTime, 0.04);
    }
  }

  public start(song: Song, startAt = 0): void {
    this.stop();
    this.activeSong = song;
    this.currentTime = Math.max(0, Math.min(this.duration, startAt));
    this.isPlaying = true;
    this.stepIndex = 0;

    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.value = this.volume * 0.18;
    this.gainNode.connect(this.ctx.destination);

    // Derive musical parameters safely from real audio features (nullable-safe)
    const valence = song.valence ?? 0.5;
    const energy = song.energy ?? 0.5;
    const danceability = song.danceability ?? 0.5;
    const acousticness = song.acousticness ?? 0.3;

    const happyScale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const moodyScale = [220.0, 246.94, 261.63, 329.63, 349.23, 392.0, 440.0, 523.25];
    const scale = valence >= 0.48 ? happyScale : moodyScale;

    // Seed deterministic melodic contour from spotify_id char codes
    const idSeed = (song.spotify_id || song.name)
      .split("")
      .reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const shiftFactor = 0.88 + ((idSeed % 7) * 0.04);

    // Tempo derived from danceability & energy (75–138 BPM feel)
    const stepMs = Math.round(360 - (energy * 115 + danceability * 65));
    const clampedStepMs = Math.max(150, Math.min(420, stepMs));

    const playNote = () => {
      if (!this.ctx || !this.gainNode || !this.isPlaying) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      // Acoustic songs use warm sine/triangle; energetic electronic tracks use filtered sawtooth
      osc.type =
        acousticness > 0.55
          ? "sine"
          : energy > 0.68
          ? "sawtooth"
          : "triangle";

      const patternIdx = (this.stepIndex + (idSeed % 5)) % scale.length;
      const octave = this.stepIndex % 4 === 0 ? 0.5 : 1;
      const freq = scale[patternIdx] * shiftFactor * octave;
      osc.frequency.setValueAtTime(freq, now);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(600 + energy * 2200, now);

      const noteDur = (clampedStepMs / 1000) * 1.15;
      env.gain.setValueAtTime(0.001, now);
      env.gain.exponentialRampToValueAtTime(0.65, now + 0.025);
      env.gain.exponentialRampToValueAtTime(0.001, now + noteDur);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.gainNode);

      osc.start(now);
      osc.stop(now + noteDur + 0.03);
      this.stepIndex++;
    };

    playNote();
    this.stepTimer = setInterval(playNote, clampedStepMs);

    this.progressTimer = setInterval(() => {
      if (!this.isPlaying) return;
      this.currentTime += 0.1;
      if (this.currentTime >= this.duration) {
        this.currentTime = this.duration;
        this.onProgress?.(this.currentTime, this.duration);
        this.stop();
        this.onEnded?.();
      } else {
        this.onProgress?.(this.currentTime, this.duration);
      }
    }, 100);
  }

  public seek(seconds: number): void {
    this.currentTime = Math.max(0, Math.min(this.duration, seconds));
    this.onProgress?.(this.currentTime, this.duration);
  }

  public pause(): void {
    this.isPlaying = false;
    if (this.stepTimer) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.progressTimer) {
      clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
  }

  public resume(): void {
    if (this.activeSong && !this.isPlaying) {
      this.start(this.activeSong, this.currentTime);
    }
  }

  public stop(): void {
    this.pause();
    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {
        // ignore disconnect errors
      }
      this.gainNode = null;
    }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
