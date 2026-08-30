import { generateMeasurePattern } from "./patterns";
import { generateMeasureSequence, type MeasurePlan } from "./sequence";
import {
  TIME_SIGNATURES,
  measureDurationMs,
  slotDurationMs,
  type TimeSignatureId,
} from "./timeSignature";

export interface ChartNote {
  id: number;
  timeMs: number;
  /** Normalized position within the play field, 0..1. */
  x: number;
  y: number;
  radius: number;
  signatureId: TimeSignatureId;
  measureIndex: number;
  isDownbeat: boolean;
  isAccent: boolean;
  isMeasureStart: boolean;
  isSwitchStart: boolean;
}

export interface MeasureTimelineEntry {
  index: number;
  signatureId: TimeSignatureId;
  startMs: number;
  endMs: number;
  isSwitchStart: boolean;
}

export interface Chart {
  notes: ChartNote[];
  measures: MeasurePlan[];
  measureTimeline: MeasureTimelineEntry[];
  totalDurationMs: number;
}

export interface ChartOptions {
  measureCount?: number;
  seed?: () => number;
  /** Lead-in silence before the first note, in ms. */
  leadInMs?: number;
}

const DEFAULT_MEASURE_COUNT = 48;
const DEFAULT_LEAD_IN_MS = 2000;
const BASE_RADIUS = 0.045;
const ACCENT_RADIUS = 0.058;

// Simple mulberry32 PRNG so a chart can be reproduced from a numeric seed if desired.
function mulberry32(seed: number): () => number {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomPosition(
  rng: () => number,
  previous: { x: number; y: number } | null,
): { x: number; y: number } {
  const margin = 0.12;
  for (let attempt = 0; attempt < 8; attempt++) {
    const x = margin + rng() * (1 - margin * 2);
    const y = margin + rng() * (1 - margin * 2);
    if (!previous) return { x, y };
    const dx = x - previous.x;
    const dy = y - previous.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    // Prefer a readable jump distance: not stacked on top of the previous note,
    // not always flying to the opposite corner either.
    if (dist > 0.14) return { x, y };
  }
  return {
    x: margin + rng() * (1 - margin * 2),
    y: margin + rng() * (1 - margin * 2),
  };
}

export function generateChart(options: ChartOptions = {}): Chart {
  const measureCount = options.measureCount ?? DEFAULT_MEASURE_COUNT;
  const leadInMs = options.leadInMs ?? DEFAULT_LEAD_IN_MS;
  const rng = options.seed ?? Math.random;

  const measures = generateMeasureSequence({ measureCount, rng });
  const notes: ChartNote[] = [];

  let measureStartMs = leadInMs;
  let noteId = 0;
  let lastPosition: { x: number; y: number } | null = null;
  const measureTimeline: MeasureTimelineEntry[] = [];

  for (const measure of measures) {
    const sig = TIME_SIGNATURES[measure.signatureId];
    const events = generateMeasurePattern(measure.signatureId, rng);
    const slotMs = slotDurationMs(sig);
    const measureDuration = measureDurationMs(sig);
    measureTimeline.push({
      index: measure.index,
      signatureId: measure.signatureId,
      startMs: measureStartMs,
      endMs: measureStartMs + measureDuration,
      isSwitchStart: measure.isSwitchStart,
    });

    for (const event of events) {
      const pos = randomPosition(rng, lastPosition);
      lastPosition = pos;
      notes.push({
        id: noteId++,
        timeMs: measureStartMs + event.slot * slotMs,
        x: pos.x,
        y: pos.y,
        radius: event.isAccent || event.isDownbeat ? ACCENT_RADIUS : BASE_RADIUS,
        signatureId: measure.signatureId,
        measureIndex: measure.index,
        isDownbeat: event.isDownbeat,
        isAccent: event.isAccent,
        isMeasureStart: event.beatIndex === 0 && event.isDownbeat,
        isSwitchStart: measure.isSwitchStart && event.beatIndex === 0 && event.isDownbeat,
      });
    }

    measureStartMs += measureDuration;
  }

  return {
    notes,
    measures,
    measureTimeline,
    totalDurationMs: measureStartMs,
  };
}

export function seededChart(seed: number, options: Omit<ChartOptions, "seed"> = {}): Chart {
  return generateChart({ ...options, seed: mulberry32(seed) });
}
