/** Minimal synthesized SFX so the chart has audible feedback without a music track. */
export class GameAudio {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  /** Call once from a user gesture (e.g. the start button) to unlock audio. */
  unlock(): void {
    this.ensureContext();
  }

  private blip(freq: number, durationSec: number, gainPeak: number, type: OscillatorType): void {
    const ctx = this.ensureContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(gainPeak, ctx.currentTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec + 0.02);
  }

  hitPerfect(): void {
    this.blip(1320, 0.09, 0.18, "sine");
  }

  hitGreat(): void {
    this.blip(980, 0.09, 0.16, "sine");
  }

  hitGood(): void {
    this.blip(700, 0.09, 0.14, "triangle");
  }

  miss(): void {
    this.blip(160, 0.14, 0.15, "sawtooth");
  }

  measureSwitch(): void {
    this.blip(440, 0.12, 0.08, "square");
  }
}
