export const BPM = 148;
export const QUARTER_NOTE_MS = 60000 / BPM;

export type TimeSignatureId = "4-4" | "3-4" | "6-8" | "10-8";

export interface TimeSignature {
  id: TimeSignatureId;
  /** Numerator: how many beat-units per measure. */
  beatsPerMeasure: number;
  /** Denominator: which note value gets one beat (4 = quarter, 8 = eighth). */
  beatUnit: 4 | 8;
  /** Display label, e.g. "4/4". */
  label: string;
  /** How many 16th-note grid slots each beat is subdivided into. */
  subdivisionsPerBeat: number;
  /** CSS color used for HUD / note theming. */
  color: string;
}

function beatMs(beatUnit: 4 | 8): number {
  // A quarter note (beatUnit 4) is one quarter note long.
  // An eighth note (beatUnit 8) is half a quarter note long.
  return QUARTER_NOTE_MS * (4 / beatUnit);
}

export const TIME_SIGNATURES: Record<TimeSignatureId, TimeSignature> = {
  "4-4": {
    id: "4-4",
    beatsPerMeasure: 4,
    beatUnit: 4,
    label: "4/4",
    subdivisionsPerBeat: 4,
    color: "var(--sig-4-4)",
  },
  "3-4": {
    id: "3-4",
    beatsPerMeasure: 3,
    beatUnit: 4,
    label: "3/4",
    subdivisionsPerBeat: 4,
    color: "var(--sig-3-4)",
  },
  "6-8": {
    id: "6-8",
    beatsPerMeasure: 6,
    beatUnit: 8,
    label: "6/8",
    subdivisionsPerBeat: 2,
    color: "var(--sig-6-8)",
  },
  "10-8": {
    id: "10-8",
    beatsPerMeasure: 10,
    beatUnit: 8,
    label: "10/8",
    subdivisionsPerBeat: 2,
    color: "var(--sig-10-8)",
  },
};

export const ALL_SIGNATURE_IDS: TimeSignatureId[] = ["4-4", "3-4", "6-8", "10-8"];

/** Duration in ms of a single beat (the denominator's note value) for a signature. */
export function beatDurationMs(sig: TimeSignature): number {
  return beatMs(sig.beatUnit);
}

/** Duration in ms of one full measure for a signature. */
export function measureDurationMs(sig: TimeSignature): number {
  return sig.beatsPerMeasure * beatDurationMs(sig);
}

/** Number of 16th-note-equivalent grid slots in one measure. */
export function gridSlotCount(sig: TimeSignature): number {
  return sig.beatsPerMeasure * sig.subdivisionsPerBeat;
}

/** Duration in ms of a single grid slot (the finest subdivision used for note placement). */
export function slotDurationMs(sig: TimeSignature): number {
  return beatDurationMs(sig) / sig.subdivisionsPerBeat;
}
