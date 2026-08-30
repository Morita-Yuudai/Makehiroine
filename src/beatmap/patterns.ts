import { TIME_SIGNATURES, type TimeSignature, type TimeSignatureId } from "./timeSignature";

/** A rhythm "cell" describes the note onsets (as 16th-grid offsets) within a single beat. */
interface WeightedCell {
  offsets: number[];
  weight: number;
}

// Cells for simple meters (4/4, 3/4): each beat = a quarter note split into 4 sixteenth slots.
const SIMPLE_BEAT_CELLS: WeightedCell[] = [
  { offsets: [0], weight: 4 }, // quarter note
  { offsets: [0, 2], weight: 4 }, // two eighths
  { offsets: [0, 1, 2, 3], weight: 1 }, // straight sixteenths
  { offsets: [0, 2, 3], weight: 2 }, // syncopated (dotted-eighth feel)
  { offsets: [0, 1, 3], weight: 1 }, // syncopated variant
  { offsets: [0, 1, 2], weight: 1 }, // triplet-ish run
  { offsets: [2], weight: 1 }, // offbeat only (anacrusis)
  { offsets: [], weight: 2 }, // rest, for breathing room
];

// Cells for compound meters (6/8, 10/8): each beat = an eighth note split into 2 sixteenth slots.
const COMPOUND_BEAT_CELLS: WeightedCell[] = [
  { offsets: [0], weight: 5 }, // plain eighth
  { offsets: [0, 1], weight: 3 }, // two sixteenths (gallop feel)
  { offsets: [1], weight: 1 }, // offbeat pickup
  { offsets: [], weight: 2 }, // rest
];

// Extra beat indices (within a measure) that get an emphasized downbeat, based on the
// traditional additive groupings of compound/odd meters (helps the meter read clearly).
const ACCENT_BEATS: Partial<Record<TimeSignatureId, number[]>> = {
  "6-8": [0, 3], // 3 + 3
  "10-8": [0, 3, 6, 8], // 3 + 3 + 2 + 2
};

export interface RhythmNoteEvent {
  /** Grid slot index (16th-note-equivalent) within the measure, 0-based. */
  slot: number;
  /** Which beat this note falls on (0-based). */
  beatIndex: number;
  /** true if this note lands on the beat's downbeat (offset 0). */
  isDownbeat: boolean;
  /** true if this beat is an accented/strong beat for this meter. */
  isAccent: boolean;
}

function weightedPick(cells: WeightedCell[], rng: () => number): WeightedCell {
  const total = cells.reduce((sum, c) => sum + c.weight, 0);
  let roll = rng() * total;
  for (const cell of cells) {
    roll -= cell.weight;
    if (roll <= 0) return cell;
  }
  return cells[cells.length - 1];
}

/**
 * Generates one measure's worth of note events for the given time signature.
 * Uses randomized rhythm "cells" per beat, combined in a huge number of possible
 * ways, so successive measures of the same signature still feel varied.
 */
export function generateMeasurePattern(
  signatureId: TimeSignatureId,
  rng: () => number = Math.random,
): RhythmNoteEvent[] {
  const sig: TimeSignature = TIME_SIGNATURES[signatureId];
  const cellPool = sig.beatUnit === 4 ? SIMPLE_BEAT_CELLS : COMPOUND_BEAT_CELLS;
  const accentBeats = new Set(ACCENT_BEATS[signatureId] ?? [0]);

  const events: RhythmNoteEvent[] = [];
  let previousWasRest = false;

  for (let beat = 0; beat < sig.beatsPerMeasure; beat++) {
    const isAccent = accentBeats.has(beat);
    let cell = weightedPick(cellPool, rng);

    // Never allow two consecutive silent beats, and always mark the downbeat
    // of accented beats (and the very first beat of the measure) so the
    // meter stays legible to the player.
    const mustHaveDownbeat = isAccent || beat === 0;
    if ((cell.offsets.length === 0 && previousWasRest) || mustHaveDownbeat) {
      const withDownbeat = cellPool.filter((c) => c.offsets.includes(0));
      cell = weightedPick(withDownbeat, rng);
    }

    previousWasRest = cell.offsets.length === 0;

    for (const offset of cell.offsets) {
      events.push({
        slot: beat * sig.subdivisionsPerBeat + offset,
        beatIndex: beat,
        isDownbeat: offset === 0,
        isAccent,
      });
    }
  }

  return events;
}
