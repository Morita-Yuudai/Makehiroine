import { ALL_SIGNATURE_IDS, type TimeSignatureId } from "./timeSignature";

/**
 * Rule (as specified by the user):
 * - The first 3 measures share the same time signature.
 * - From the 4th measure onward, each new measure has a 40% chance of
 *   switching to a *different* time signature than the current one.
 * - Once a switch happens, the new signature is locked for at least the
 *   next 3 measures before another switch can be rolled.
 */
const MIN_RUN_LENGTH = 3;
const SWITCH_PROBABILITY = 0.4;

export interface MeasurePlan {
  index: number;
  signatureId: TimeSignatureId;
  /** true if this measure is the first one of a new run (a switch just happened, or it's the very first measure). */
  isSwitchStart: boolean;
}

export interface SequenceOptions {
  measureCount: number;
  rng?: () => number;
  initialSignatureId?: TimeSignatureId;
}

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

function pickDifferentSignature(
  current: TimeSignatureId,
  rng: () => number,
): TimeSignatureId {
  const candidates = ALL_SIGNATURE_IDS.filter((id) => id !== current);
  return pickRandom(candidates, rng);
}

export function generateMeasureSequence(options: SequenceOptions): MeasurePlan[] {
  const { measureCount, rng = Math.random } = options;
  const plans: MeasurePlan[] = [];

  let currentSignature: TimeSignatureId =
    options.initialSignatureId ?? pickRandom(ALL_SIGNATURE_IDS, rng);
  let runLength = 0;

  for (let i = 0; i < measureCount; i++) {
    let isSwitchStart = false;

    if (runLength >= MIN_RUN_LENGTH && rng() < SWITCH_PROBABILITY) {
      currentSignature = pickDifferentSignature(currentSignature, rng);
      runLength = 0;
      isSwitchStart = true;
    }

    if (i === 0) {
      isSwitchStart = true;
    }

    plans.push({ index: i, signatureId: currentSignature, isSwitchStart });
    runLength += 1;
  }

  return plans;
}
