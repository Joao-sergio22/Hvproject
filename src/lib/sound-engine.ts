// Lightweight Web Audio API sound synthesizer — zero external audio dependencies

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getContext(): AudioContext | null {
    if (typeof window === "undefined" || this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = "sine",
    gainPeak = 0.14,
    delay = 0
  ): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const safeDuration = Math.max(duration, 0.05);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDuration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + safeDuration + 0.02);
    } catch {
      // Never let Web Audio restrictions break UI interactions
    }
  }

  public click(): void {
    this.playTone(540, 0.07, "triangle", 0.09);
  }

  public tick(urgent = false): void {
    this.playTone(urgent ? 880 : 620, 0.06, "sine", urgent ? 0.12 : 0.06);
  }

  public correct(): void {
    this.playTone(523.25, 0.14, "triangle", 0.15, 0);
    this.playTone(659.25, 0.14, "triangle", 0.15, 0.09);
    this.playTone(783.99, 0.25, "triangle", 0.16, 0.18);
  }

  public wrong(): void {
    this.playTone(260, 0.16, "sawtooth", 0.1, 0);
    this.playTone(195, 0.26, "sawtooth", 0.1, 0.14);
  }

  public fanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, "triangle", 0.15, idx * 0.11);
    });
  }
}

export const soundEngine = new SoundEngine();
