import { CONFIDENCE_WEIGHTS } from "./constants";
import type { ConfidenceInput } from "./types";

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

/** Weighted confidence score in [0, 1]. */
export function computeConfidence(input: ConfidenceInput): number {
  const w = CONFIDENCE_WEIGHTS;
  const linear =
    w.intent * input.intent_confidence +
    w.relevance * input.relevance +
    w.persona_fit * input.persona_fit +
    w.engagement * input.engagement -
    w.risk * input.risk -
    w.fatigue * input.fatigue;
  return sigmoid(linear * 4 - 2);
}

export function passesStochasticGate(confidence: number, threshold: number): boolean {
  if (confidence < threshold) return false;
  return Math.random() < confidence;
}
