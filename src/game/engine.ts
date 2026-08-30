import type { Chart, ChartNote, MeasureTimelineEntry } from "../beatmap/chart";
import { TIME_SIGNATURES, type TimeSignatureId } from "../beatmap/timeSignature";
import { GameAudio } from "./audio";

export type Judgement = "perfect" | "great" | "good" | "miss";

const JUDGE_WINDOWS_MS: Record<Exclude<Judgement, "miss">, number> = {
  perfect: 50,
  great: 100,
  good: 160,
};
const MISS_WINDOW_MS = 160;
const APPROACH_MS = 850;
const TRAIL_MS = 1500;

interface RuntimeNote extends ChartNote {
  judged: boolean;
  judgement: Judgement | null;
}

export interface EngineStats {
  score: number;
  combo: number;
  maxCombo: number;
  totalNotes: number;
  judged: number;
  counts: Record<Judgement, number>;
  currentSignatureId: TimeSignatureId;
  progress: number; // 0..1
}

export interface EngineCallbacks {
  onStats: (stats: EngineStats) => void;
  onJudgement: (judgement: Judgement, note: ChartNote) => void;
  onMeasureSwitch: (entry: MeasureTimelineEntry) => void;
  onComplete: (stats: EngineStats) => void;
}

const JUDGE_SCORE: Record<Judgement, number> = {
  perfect: 300,
  great: 100,
  good: 50,
  miss: 0,
};

export class RhythmGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private chart: Chart;
  private callbacks: EngineCallbacks;
  private audio: GameAudio;

  private notes: RuntimeNote[];
  private nextUnspawnedIndex = 0;
  private activeNotes: RuntimeNote[] = [];

  private cursor = { x: 0.5, y: 0.5, visible: false };
  private startTime = 0;
  private rafId = 0;
  private running = false;
  private finished = false;

  private stats: EngineStats;
  private currentMeasureIdx = 0;

  constructor(canvas: HTMLCanvasElement, chart: Chart, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;
    this.chart = chart;
    this.callbacks = callbacks;
    this.audio = new GameAudio();

    this.notes = chart.notes.map((n) => ({ ...n, judged: false, judgement: null }));
    this.stats = {
      score: 0,
      combo: 0,
      maxCombo: 0,
      totalNotes: this.notes.length,
      judged: 0,
      counts: { perfect: 0, great: 0, good: 0, miss: 0 },
      currentSignatureId: chart.measureTimeline[0]?.signatureId ?? "4-4",
      progress: 0,
    };

    this.resize();
    window.addEventListener("resize", this.resize);
    canvas.addEventListener("pointerdown", this.handlePointerDown);
    canvas.addEventListener("pointermove", this.handlePointerMove);
  }

  private resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private get fieldSize(): { w: number; h: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { w: rect.width, h: rect.height };
  }

  private toPixel(nx: number, ny: number): { x: number; y: number } {
    const { w, h } = this.fieldSize;
    return { x: nx * w, y: ny * h };
  }

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.cursor.x = (e.clientX - rect.left) / rect.width;
    this.cursor.y = (e.clientY - rect.top) / rect.height;
    this.cursor.visible = true;
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.handlePointerMove(e);
    if (!this.running) return;
    const now = performance.now() - this.startTime;
    this.tryHit(now);
  };

  private tryHit(now: number): void {
    const { w, h } = this.fieldSize;
    const scale = Math.min(w, h);
    let best: RuntimeNote | null = null;
    let bestDiff = Infinity;

    for (const note of this.activeNotes) {
      if (note.judged) continue;
      const diff = Math.abs(now - note.timeMs);
      if (diff > MISS_WINDOW_MS) continue;
      const pos = this.toPixel(note.x, note.y);
      const dx = this.cursor.x * w - pos.x;
      const dy = this.cursor.y * h - pos.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > note.radius * scale) continue;
      if (diff < bestDiff) {
        best = note;
        bestDiff = diff;
      }
    }

    if (!best) return;
    const judgement = this.classify(bestDiff);
    this.judge(best, judgement);
  }

  private classify(diff: number): Judgement {
    if (diff <= JUDGE_WINDOWS_MS.perfect) return "perfect";
    if (diff <= JUDGE_WINDOWS_MS.great) return "great";
    if (diff <= JUDGE_WINDOWS_MS.good) return "good";
    return "miss";
  }

  private judge(note: RuntimeNote, judgement: Judgement): void {
    note.judged = true;
    note.judgement = judgement;
    this.stats.judged += 1;
    this.stats.counts[judgement] += 1;
    this.stats.score += JUDGE_SCORE[judgement];

    if (judgement === "miss") {
      this.stats.combo = 0;
      this.audio.miss();
    } else {
      this.stats.combo += 1;
      this.stats.maxCombo = Math.max(this.stats.maxCombo, this.stats.combo);
      if (judgement === "perfect") this.audio.hitPerfect();
      else if (judgement === "great") this.audio.hitGreat();
      else this.audio.hitGood();
    }

    this.callbacks.onJudgement(judgement, note);
  }

  start(): void {
    this.audio.unlock();
    this.running = true;
    this.finished = false;
    this.startTime = performance.now();
    this.loop();
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  destroy(): void {
    this.stop();
    window.removeEventListener("resize", this.resize);
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
  }

  private updateMeasureTracking(now: number): void {
    const timeline = this.chart.measureTimeline;
    while (
      this.currentMeasureIdx < timeline.length - 1 &&
      now >= timeline[this.currentMeasureIdx].endMs
    ) {
      this.currentMeasureIdx += 1;
      const entry = timeline[this.currentMeasureIdx];
      if (entry.isSwitchStart) {
        this.audio.measureSwitch();
        this.callbacks.onMeasureSwitch(entry);
      }
    }
    this.stats.currentSignatureId = timeline[this.currentMeasureIdx]?.signatureId ?? "4-4";
  }

  private loop = (): void => {
    if (!this.running) return;
    const now = performance.now() - this.startTime;

    this.updateMeasureTracking(now);

    while (
      this.nextUnspawnedIndex < this.notes.length &&
      this.notes[this.nextUnspawnedIndex].timeMs - APPROACH_MS <= now
    ) {
      this.activeNotes.push(this.notes[this.nextUnspawnedIndex]);
      this.nextUnspawnedIndex += 1;
    }

    for (const note of this.activeNotes) {
      if (!note.judged && now - note.timeMs > MISS_WINDOW_MS) {
        this.judge(note, "miss");
      }
    }
    this.activeNotes = this.activeNotes.filter(
      (n) => now - n.timeMs <= TRAIL_MS && (!n.judged || now - n.timeMs <= 250),
    );

    this.stats.progress = Math.min(1, now / this.chart.totalDurationMs);
    this.callbacks.onStats({ ...this.stats, counts: { ...this.stats.counts } });

    this.render(now);

    if (!this.finished && now > this.chart.totalDurationMs + TRAIL_MS) {
      this.finished = true;
      this.running = false;
      this.callbacks.onComplete({ ...this.stats, counts: { ...this.stats.counts } });
      return;
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private render(now: number): void {
    const { w, h } = this.fieldSize;
    const scale = Math.min(w, h);
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);

    // subtle background grid
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= w; gx += 40) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 0; gy <= h; gy += 40) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }
    ctx.restore();

    // draw notes back-to-front so the soonest note is on top
    for (let i = this.activeNotes.length - 1; i >= 0; i--) {
      const note = this.activeNotes[i];
      const pos = this.toPixel(note.x, note.y);
      const r = note.radius * scale;
      const sigColorVar = TIME_SIGNATURES[note.signatureId].color;
      const color = getComputedColor(sigColorVar);

      if (note.judged) {
        if (note.judgement === "miss") continue;
        const age = now - note.timeMs;
        const fade = Math.max(0, 1 - age / 250);
        ctx.globalAlpha = fade;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r * (1 + (1 - fade) * 0.6), 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.globalAlpha = 1;
        continue;
      }

      const timeToHit = note.timeMs - now;
      const approachT = Math.max(0, Math.min(1, timeToHit / APPROACH_MS));

      // approach ring shrinking down to the note radius
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r + r * 2.2 * approachT, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // note body
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.28;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = note.isAccent || note.isDownbeat ? 4 : 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();

      if (note.isMeasureStart) {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }

    if (this.cursor.visible) {
      ctx.beginPath();
      ctx.arc(this.cursor.x * w, this.cursor.y * h, 10, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.9;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

function getComputedColor(cssVarExpr: string): string {
  // cssVarExpr looks like "var(--sig-4-4)"; resolve against document root.
  const match = /var\((--[a-z0-9-]+)\)/i.exec(cssVarExpr);
  if (!match) return cssVarExpr;
  const value = getComputedStyle(document.documentElement).getPropertyValue(match[1]);
  return value.trim() || "#ffffff";
}
