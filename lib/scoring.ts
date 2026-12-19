// How the overall swing score is worked out. Pure, so it can be tested in Node.
import type { Metric, SwingRecord } from "./types";

/**
 * How much each check counts towards the overall score.
 * 3 = decides the shot, 2 = important, 1 = minor or hard to see from a face-on camera.
 */
export const WEIGHTS: Record<string, 1 | 2 | 3> = {
  slide: 3,        // Weight shift at impact
  tempo: 3,        // Tempo
  finish: 2,       // Finish balance
  stance: 2,       // Stance width
  head: 2,         // Head movement
  sway: 2,         // Hip sway in backswing
  weight: 1,       // Weight centre at address
  shoulderTilt: 1, // Shoulder tilt at address
  spineTilt: 1,    // Spine tilt away from target
  leadArm: 1,      // Lead arm at top
  arc: 1,          // Swing arc width
  shoulderTurn: 1, // Estimate from a face-on camera
  hipTurn: 1,      // Estimate
  xFactor: 1,      // Estimate
};

export const weightOf = (key: string) => WEIGHTS[key] ?? 1;

export const WEIGHT_WORD: Record<1 | 2 | 3, string> = { 3: "Counts most", 2: "Counts more", 1: "Counts less" };

/** Weighted average of the scored checks, 0–100. */
export function weightedOverall(metrics: Metric[]): number {
  let sum = 0, total = 0;
  for (const m of metrics) {
    if (m.score === null || !Number.isFinite(m.score)) continue;
    const w = weightOf(m.key);
    sum += m.score * w; total += w;
  }
  return total ? Math.round(sum / total) : 0;
}

/** Re-scores a saved swing with the current rules, so old and new swings compare fairly. */
export function rescore<T extends SwingRecord | undefined>(s: T): T {
  if (!s?.analysis?.metrics?.length) return s;
  return { ...s, analysis: { ...s.analysis, overall: weightedOverall(s.analysis.metrics) } };
}
