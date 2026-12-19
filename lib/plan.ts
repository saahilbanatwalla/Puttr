// Builds a play-as-you-go practice list from saved swings, per club.
// Rules only: no AI, no cost. Every drill links to the published article it comes from.
import { SPECS } from "./metrics";
import { fixForDir, plainIdeal, plainName } from "./plain";
import { S, type Source } from "./sources";
import type { Club, SwingRecord } from "./types";

export type Drill = { name: string; how: string; reps: string; cue: string; source: Source };

// Keyed by `${metric}:${low|high}`, two drills where good ones exist.
const DRILLS: Record<string, Drill[]> = {
  "stance:low": [{ name: "Alignment-rod stance check", how: "Hold a rod across your shoulders and note their width, then lay it on the ground. Wedges: outsides of your feet under the outsides of your shoulders. Mid-irons: shoelaces there. Driver: insides of your feet there.", reps: "Check before every club change", cue: "Wider for longer clubs", source: S.porzak }],
  "stance:high": [{ name: "Alignment-rod stance check", how: "Use the same rod check and bring your feet in to match the club. Too wide a stance restricts your hip turn.", reps: "Check before every club change", cue: "Narrower base, freer hips", source: S.porzak }],
  "shoulderTilt:low": [{ name: "Trail shoulder lower", how: "At address, let your hips tilt slightly away from the target so your trail shoulder sits lower than your lead shoulder, matching your lower trail hand on the grip.", reps: "Every setup for a session", cue: "Trail shoulder low", source: S.gdTilt }],
  "shoulderTilt:high": [{ name: "Level-ish shoulders", how: "Hips and shoulders should be mostly level at address, tilting only slightly away from the target. Check it in a mirror or on a Puttr clip.", reps: "10 setup checks", cue: "Gentle tilt, not a lean", source: S.gdTilt }],
  "spineTilt:low": [{ name: "Bump and tilt setup", how: "At address, bump your hips slightly toward the target while you tilt your upper body away from it. More tilt helps launch the ball higher.", reps: "Every setup for a session", cue: "Hips forward, head back", source: S.titleistTilt }],
  "spineTilt:high": [{ name: "Match address to impact", how: "Set up with about the side bend you'll have at impact, rather than leaning far back. For a driver that's roughly 15°; less for irons.", reps: "10 setup checks", cue: "Tilt, don't lean", source: S.golfTilt15 }],
  "weight:low": [{ name: "50/50 pressure start", how: "Before you take the club back, feel your weight evenly spread between both feet. Then let it move to your trail side and back to your lead side.", reps: "Every ball for a session", cue: "Start 50/50", source: S.mgsPressure }],
  "weight:high": [{ name: "50/50 pressure start", how: "Your weight is starting toward the target. Even it out between both feet before you start, so you can load your trail side.", reps: "Every ball for a session", cue: "Start 50/50", source: S.mgsPressure }],
  "tempo:low": [
    { name: "Metronome swings", how: "Set a free metronome app to a steady beat. Start back on one beat, reach the top on the next, and strike on the third, aiming for a 3 : 1 rhythm.", reps: "3 sets of 10 balls", cue: "Back-two-three, hit", source: S.wrxTempo },
    { name: "Pause at the top", how: "Swing to the top, hold for a beat, then swing through. It stops you rushing the backswing.", reps: "10 balls", cue: "Finish the backswing", source: S.mgsTempo },
  ],
  "tempo:high": [
    { name: "Tempo matching", how: "Hit 5 balls with a normal swing focusing only on rhythm, then hit 5 more matching that exact timing. Ignore where the ball goes.", reps: "2 rounds of 10 balls", cue: "Same timing every ball", source: S.wrxTempo },
    { name: "Metronome swings", how: "Use a metronome to keep the backswing smooth, then make the downswing take one beat. Aim for 3 : 1.", reps: "3 sets of 10 balls", cue: "Smooth back, quick through", source: S.wrxTempo },
  ],
  "shoulderTurn:low": [
    { name: "Turn the trail shoulder behind you", how: "Instead of thinking about your lead shoulder, focus on turning your trail shoulder behind you in the backswing.", reps: "15 slow swings, then 15 balls", cue: "Trail shoulder behind", source: S.breedTurn },
    { name: "Closed-stance turns", how: "Set your trail foot back at address and make full swings. The closed stance makes a full shoulder turn easier to feel.", reps: "15 balls", cue: "Full turn", source: S.gmShoulder },
  ],
  "hipTurn:low": [
    { name: "Drop the trail foot back", how: "If your hips feel tight, drop your trail foot back slightly and flare your feet out a little. It frees up your hips to turn.", reps: "Use it for a full session", cue: "Let the hips turn", source: S.phillipsHip },
    { name: "Bag-at-the-lead-hip turn", how: "Stand a golf bag just in front of your lead hip. Turn to the top so your lead hip just grazes the bag.", reps: "15 slow swings", cue: "Turn, just touch", source: S.clearwaterHip },
  ],
  "hipTurn:high": [{ name: "Trail foot square", how: "Turn your trail foot in a little so it sits at a right angle to the target line. It acts as a governor on how far your hips turn.", reps: "15 balls", cue: "Anchor the trail leg", source: S.golfMagicFoot }],
  "xFactor:low": [{ name: "Turn the trail shoulder behind you", how: "Let your hips turn naturally while your shoulders keep going, turning your trail shoulder behind you.", reps: "15 slow swings", cue: "Shoulders past hips", source: S.breedTurn }],
  "xFactor:high": [{ name: "Let the hips go", how: "Coaches warn that very large shoulder–hip separation stresses the lower back. Let your hips turn more with your shoulders.", reps: "15 easy swings", cue: "Turn together, no strain", source: S.tpiX }],
  "sway:high": [
    { name: "Inside the barrel", how: "Picture a barrel around your hips. Turn your trail hip behind you in the backswing without bumping the barrel's side.", reps: "20 slow swings, then 20 balls", cue: "Turn, don't slide", source: S.gmSway2026 },
    { name: "Club-across-the-body turn", how: "Hold a club across your body at both ends and make backswing turns, feeling the difference between turning and sliding.", reps: "15 reps", cue: "Rotate in place", source: S.sprecherSway },
  ],
  "sway:low": [{ name: "Three-ball shadow check", how: "With the sun behind you, set three balls along your shadow at address. Make backswings and keep each part of your shadow over its ball.", reps: "15 swings", cue: "Stay centred", source: S.roseShadow }],
  "head:high": [
    { name: "Three-ball shadow check", how: "With the sun behind you, set three balls along your shadow at address. Make backswings and keep your head's shadow over its ball.", reps: "15 swings", cue: "Stay centred", source: S.roseShadow },
    { name: "Doorway drill", how: "Rest the lead side of your head lightly on a doorframe or post and make backswings. Notice if your head leaves it.", reps: "10 slow swings", cue: "Steady, not frozen", source: S.doorway },
  ],
  "leadArm:low": [
    { name: "Armband drill", how: "Your lead arm can only stay straight if your trail arm folds at the right rate. Keep the trail elbow from over-folding at the top.", reps: "15 slow swings", cue: "Fold less, stay long", source: S.gmArmband },
    { name: "Width drill", how: "Grip your trail arm with your lead hand about 10 cm above the wrist and swing back, stopping the trail arm folding too early.", reps: "10 swings", cue: "Feel the width", source: S.maliziaWidth },
  ],
  "arc:low": [
    { name: "Width drill", how: "Grip your trail arm with your lead hand about 10 cm above the wrist and swing back, stopping the trail arm folding too early.", reps: "10 swings", cue: "Feel the width", source: S.maliziaWidth },
    { name: "Turn the arms around you", how: "Don't lift your arms in the takeaway. Turn them around your body while tilting your shoulders.", reps: "15 slow swings", cue: "Around, not up", source: S.golftecTakeaway },
  ],
  "arc:high": [{ name: "Glove under the armpit", how: "Tuck a glove under your lead armpit and keep a light squeeze as you start back, so your arms don't lift away from your body.", reps: "15 half swings", cue: "Stay connected", source: S.mgsGlove }],
  "slide:low": [
    { name: "Hip bump half swings", how: "Without a ball, set up and gently bump your hips toward the target, then make hip-high to hip-high swings with your elbows close together.", reps: "20 swings, then 20 balls", cue: "Bump, then swing", source: S.golftecSway },
    { name: "Step drill", how: "Start with your feet together. As you swing back, step your lead foot toward the target so your weight moves forward before the top.", reps: "15 balls", cue: "Step and turn", source: S.stepDrill },
  ],
  "slide:high": [{ name: "Turn, don't lean", how: "Many golfers reach their lead side by sliding or leaning, which takes them past the ball and onto the outside of the lead foot. Shift, then rotate.", reps: "20 balls", cue: "Rotate around the lead leg", source: S.ruggiero }],
  "finish:low": [
    { name: "Hold the finish", how: "After every shot, hold your finish for 3 seconds: tall, weight on your lead foot, club behind your head.", reps: "Every ball", cue: "Tall and still", source: S.mgsFinish },
    { name: "Posing drill", how: "Close your eyes, swing without a ball, and pose in your finish for a slow count of three.", reps: "10 swings", cue: "Balance first", source: S.keiserPose },
  ],
  "finish:high": [{ name: "Feet-together swings", how: "Hit balls with your feet together. If you're off balance you'll know straight away, so it slows you down and fixes your sequence.", reps: "15 balls", cue: "Balance before speed", source: S.mgsFinish }],
};

const MAINTENANCE: Drill[] = [
  { name: "Tempo matching", how: "Hit 5 balls focusing only on rhythm, then 5 more matching that timing exactly.", reps: "2 rounds of 10 balls", cue: "Same timing every ball", source: S.wrxTempo },
  { name: "Hold the finish", how: "Hold every finish for 3 seconds to keep your balance and sequence sharp.", reps: "Every ball", cue: "Tall and still", source: S.mgsFinish },
];

export type ClubFilter = Club | "all";
export type Focus = { key: string; label: string; avgScore: number; idealText: string; dir: "low" | "high"; fix: string; drills: Drill[] };
export type Plan = {
  club: ClubFilter;
  basedOn: number;
  overallAvg: number;
  trend: number | null;
  tempoSpread: number | null;
  focus: Focus[];
  strengths: string[];
  maintenance: Drill[];
  /** Changes whenever the focus areas change, so ticked drills reset. */
  signature: string;
};

/** First drill for a check that is too low or too high. */
export const drillFor = (key: string, dir: "low" | "high"): Drill | undefined => DRILLS[`${key}:${dir}`]?.[0];

const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function buildPlan(all: SwingRecord[], club: ClubFilter = "all"): Plan | null {
  const swings = all.filter((s) => club === "all" || s.club === club).sort((a, b) => b.createdAt - a.createdAt).slice(0, 10);
  if (!swings.length) return null;

  const byKey = new Map<string, { scores: number[]; miss: number[] }>();
  for (const s of swings) for (const m of s.analysis.metrics) {
    if (m.score === null || !SPECS[m.key]) continue;
    const e = byKey.get(m.key) ?? { scores: [], miss: [] };
    e.scores.push(m.score); e.miss.push(m.miss);
    byKey.set(m.key, e);
  }
  const ranked = [...byKey.entries()].map(([key, e]) => ({ key, s: avg(e.scores), m: avg(e.miss) })).sort((a, b) => a.s - b.s);
  const latest = swings[0].analysis.metrics;

  const focus: Focus[] = ranked.filter((x) => x.s < 85).slice(0, 3).map((x) => {
    const dir = x.m < 0 ? "low" : "high";
    return {
      key: x.key, label: plainName(x.key, SPECS[x.key].label), avgScore: Math.round(x.s),
      idealText: (() => { const m = latest.find((y) => y.key === x.key); return m ? plainIdeal(m) : ""; })(), dir,
      fix: fixForDir(x.key, dir),
      drills: DRILLS[`${x.key}:${dir}`] ?? MAINTENANCE.slice(0, 1),
    };
  });
  const strengths = ranked.filter((x) => x.s >= 90).slice(-3).reverse().map((x) => plainName(x.key, SPECS[x.key].label));

  const overall = swings.map((s) => s.analysis.overall);
  const half = Math.floor(overall.length / 2);
  const trend = overall.length >= 4 ? Math.round(avg(overall.slice(0, half)) - avg(overall.slice(half))) : null;
  const tempos = swings.map((s) => s.analysis.tempoRatio).filter(Number.isFinite);
  const tm = tempos.length ? avg(tempos) : 0;
  const tempoSpread = tempos.length >= 3 ? Number(Math.sqrt(avg(tempos.map((t) => (t - tm) ** 2))).toFixed(1)) : null;

  return {
    club, basedOn: swings.length, overallAvg: Math.round(avg(overall)), trend, tempoSpread, focus, strengths,
    maintenance: focus.length ? [] : MAINTENANCE,
    signature: focus.map((f) => `${f.key}:${f.dir}`).join("|") || "maintenance",
  };
}

// ---- Ticked drills: stored per club, wiped automatically when the focus areas change ----
type Progress = { signature: string; done: Record<string, boolean> };
const key = (club: ClubFilter) => `puttr-plan-progress-${club}`;

export function loadProgress(plan: Plan): Record<string, boolean> {
  try {
    const p = JSON.parse(localStorage.getItem(key(plan.club)) || "null") as Progress | null;
    if (p && p.signature === plan.signature) return p.done;
    localStorage.setItem(key(plan.club), JSON.stringify({ signature: plan.signature, done: {} }));
  } catch {}
  return {};
}
export function saveProgress(plan: Plan, done: Record<string, boolean>) {
  try { localStorage.setItem(key(plan.club), JSON.stringify({ signature: plan.signature, done })); } catch {}
}
