// Plain-English wording for every check. Works from the measurements saved with each swing,
// so old and new swings get the same wording. Pure: no React, no browser APIs.
import type { Metric } from "./types";

/** Rough body sizes used to turn fractions into centimetres. */
export type BodyCtx = { shoulderCm: number; stanceCm: number };

/** Shoulder width ≈ 23% of height (adult average); stance width comes from this swing's own stance check. */
export function bodyCtx(metrics: Metric[], heightCm = 175): BodyCtx {
  const shoulderCm = heightCm * 0.23;
  const stance = metrics.find((m) => m.key === "stance")?.value;
  return { shoulderCm, stanceCm: shoulderCm * (stance && stance > 0.4 && stance < 3 ? stance : 1.3) };
}

export type Group = "setup" | "turn" | "strike";

type P = {
  name: string;
  group: Group;
  /** Short value for the chip. */
  show: (m: Metric, c: BodyCtx) => string;
  ideal: (lo: number, hi: number, c?: BodyCtx) => string;
  good: string;
  /** What the swing did when it was below / above the ideal. */
  low: (m: Metric, c: BodyCtx) => string;
  high: (m: Metric, c: BodyCtx) => string;
  fixLow: string;
  fixHigh: string;
  /** Used in "Good … and …" */
  praise: string;
};

const cm = (frac: number, ref: number) => Math.max(1, Math.round(Math.abs(frac) * ref));
const deg = (m: Metric) => `${m.value}°`;
const stanceRef = (c: BodyCtx) => c.stanceCm;

export const PLAIN: Record<string, P> = {
  stance: {
    name: "Stance width", group: "setup", praise: "stance",
    show: (m, c) => `~${Math.round(m.value * c.shoulderCm)} cm`,
    ideal: (lo, hi, c) => `${lo}–${hi}× your shoulder width${c ? ` (about ${Math.round(lo * c.shoulderCm)}–${Math.round(hi * c.shoulderCm)} cm)` : ""}`,
    good: "Your feet were a good width apart for this club.",
    low: (m) => `Your feet were close together for this club, about ${m.value}× your shoulder width.`,
    high: (m) => `Your feet were wide apart for this club, about ${m.value}× your shoulder width.`,
    fixLow: "Widen your stance a little. A wider base lets you turn without losing balance.",
    fixHigh: "Bring your feet in a little. Too wide a stance stops your hips turning.",
  },
  shoulderTilt: {
    name: "Shoulder tilt at setup", group: "setup", praise: "setup",
    show: deg,
    ideal: (lo, hi) => `Back shoulder slightly lower than the front (${lo}–${hi}°)`,
    good: "Your back shoulder sat slightly lower than your front one, as it should.",
    low: () => "Your shoulders were nearly level at setup.",
    high: () => "Your back shoulder dropped a lot lower than your front one.",
    fixLow: "Let your back shoulder sit a touch lower. Your back hand is lower on the grip, so this is natural.",
    fixHigh: "Raise your back shoulder a little. Dropping it too far makes you hit the ground first or hit up on the ball.",
  },
  spineTilt: {
    name: "Upper-body lean", group: "setup", praise: "posture",
    show: deg,
    ideal: (lo, hi) => `Upper body leaning slightly away from the target (${lo}–${hi}°)`,
    good: "Your upper body leaned slightly back, behind the ball.",
    low: () => "Your upper body leaned toward the target at setup.",
    high: () => "Your upper body leaned well back, away from the target.",
    fixLow: "Lean your upper body slightly away from the target. Leaning toward it makes the swing steep and choppy.",
    fixHigh: "Stand a little more over the ball. Leaning too far back leads to hitting the ground first or topping it.",
  },
  weight: {
    name: "Weight at setup", group: "setup", praise: "balance at setup",
    show: (m, c) => (Math.abs(m.value) < 0.03 ? "Centred" : `~${cm(m.value, stanceRef(c))} cm ${m.value < 0 ? "back" : "forward"}`),
    ideal: () => "Weight evenly between both feet",
    good: "Your weight was nicely centred between your feet.",
    low: (m, c) => `At setup your hips sat about ${cm(m.value, stanceRef(c))} cm toward your back foot.`,
    high: (m, c) => `At setup your hips sat about ${cm(m.value, stanceRef(c))} cm toward the target.`,
    fixLow: "Start with your weight evenly between both feet.",
    fixHigh: "Start with your weight evenly between both feet, not leaning toward the target.",
  },
  tempo: {
    name: "Tempo", group: "turn", praise: "rhythm",
    show: (m) => `${m.value} : 1`,
    ideal: () => "About 3 : 1: the backswing takes three times as long as the downswing",
    good: "Smooth rhythm: your backswing took about three times as long as your downswing.",
    low: (m) => `Your backswing was rushed: it took only ${m.value} times as long as your downswing.`,
    high: (m) => `Your downswing was slow: your backswing took ${m.value} times as long.`,
    fixLow: "Slow the start of your backswing and let the club reach the top before you start down. Try counting \"one-two-three\" back and \"hit\" down.",
    fixHigh: "Keep the smooth backswing, then speed up through the ball instead of easing into it.",
  },
  shoulderTurn: {
    name: "Shoulder turn", group: "turn", praise: "full turn",
    show: (m) => `~${m.value}°`,
    ideal: () => "About a quarter turn, until your back faces the target (80–90°)",
    good: "Your shoulders made a full turn.",
    low: (m) => `Your shoulders turned about ${m.value}°, less than a full turn.`,
    high: () => "Your shoulders made a big, full turn.",
    fixLow: "Turn until your back faces the target. A fuller turn gives you power without swinging harder.",
    fixHigh: "",
  },
  hipTurn: {
    name: "Hip turn", group: "turn", praise: "hip turn",
    show: (m) => `~${m.value}°`,
    ideal: () => "About half as much as your shoulders (40–60°)",
    good: "Your hips turned about the right amount.",
    low: (m) => `Your hips barely turned, only about ${m.value}°.`,
    high: (m) => `Your hips turned a lot, about ${m.value}°.`,
    fixLow: "Let your back hip turn behind you a bit more. Locked hips strain your back and shorten your turn.",
    fixHigh: "Keep a little bend in your back knee so your hips don't spin too far. You need some stretch between hips and shoulders for speed.",
  },
  xFactor: {
    name: "Coil (shoulders turning past hips)", group: "turn", praise: "coil",
    show: (m) => `~${m.value}°`,
    ideal: () => "Shoulders turn 30–55° further than your hips",
    good: "Good stretch between your upper and lower body.",
    low: () => "Your shoulders and hips turned together, so there was little stretch to unwind.",
    high: () => "Your shoulders turned much further than your hips.",
    fixLow: "Turn your shoulders more than your hips. That stretch is what unwinds into speed.",
    fixHigh: "Let your hips turn a little more. Too much twist loads your lower back.",
  },
  sway: {
    name: "Hips sliding sideways", group: "turn", praise: "steady hips",
    show: (m, c) => (Math.abs(m.value) < 0.03 ? "None" : `~${cm(m.value, stanceRef(c))} cm`),
    ideal: (lo, hi, c) => `Hips turn on the spot${c ? ` (under about ${cm(hi, stanceRef(c))} cm of slide)` : ""}`,
    good: "Your hips turned on the spot instead of sliding.",
    low: (m, c) => `On the way back your hips slid about ${cm(m.value, stanceRef(c))} cm toward the target instead of away from it.`,
    high: (m, c) => `On the way back your hips slid about ${cm(m.value, stanceRef(c))} cm away from the target instead of turning.`,
    fixLow: "Let your weight move into your back foot as you turn, instead of leaning toward the target.",
    fixHigh: "Turn your hips around your back leg as if standing in a barrel, instead of sliding sideways. Sliding makes contact hit-and-miss.",
  },
  head: {
    name: "Head movement", group: "strike", praise: "steady head",
    show: (m, c) => `~${cm(m.value, c.shoulderCm)} cm`,
    ideal: (lo, hi, c) => `Head stays steady${c ? ` (under about ${cm(hi, c.shoulderCm)} cm of drift)` : ""}`,
    good: "Your head stayed steady.",
    low: () => "Your head stayed steady.",
    high: (m, c) => `Your head moved about ${cm(m.value, c.shoulderCm)} cm between setup and hitting the ball.`,
    fixLow: "",
    fixHigh: "Keep your head steady but not frozen: it can turn a little, but shouldn't slide. A moving head moves the bottom of your swing, so you hit the ground first or top the ball.",
  },
  leadArm: {
    name: "Front arm straightness", group: "turn", praise: "straight front arm",
    show: deg,
    ideal: () => "Fairly straight at the top of the backswing (155–180°, where 180° is straight)",
    good: "Your front arm stayed nicely straight.",
    low: () => "Your front arm bent quite a lot at the top of your backswing.",
    high: () => "Your front arm stayed nicely straight.",
    fixLow: "Keep your front arm long at the top, without locking the elbow. A bent arm shrinks your swing and makes it harder to repeat.",
    fixHigh: "",
  },
  arc: {
    name: "Swing width", group: "turn", praise: "wide swing",
    show: (m) => (m.value < m.lo ? "Narrow" : m.value > m.hi ? "Very wide" : "Good width"),
    ideal: () => "Hands move out away from your body on the way back",
    good: "Your swing had good width.",
    low: () => "Your hands stayed close to your body as you took the club back.",
    high: () => "Your hands reached a long way out on the way back.",
    fixLow: "Push the club back low and wide at the start of the backswing. A wider swing creates more speed.",
    fixHigh: "Keep your arms connected to your body instead of reaching away.",
  },
  slide: {
    name: "Moving onto your front foot", group: "strike", praise: "weight shift",
    show: (m, c) => `~${cm(m.value, stanceRef(c))} cm ${m.value < 0 ? "back" : "forward"}`,
    ideal: (lo, hi, c) => `Hips move toward the target by impact${c ? ` (about ${cm(lo, stanceRef(c))}–${cm(hi, stanceRef(c))} cm)` : ""}`,
    good: "You moved your weight onto your front foot well.",
    low: (m, c) => m.value < 0
      ? `At impact your hips were about ${cm(m.value, stanceRef(c))} cm behind where they started, so your weight stayed on your back foot.`
      : `At impact your hips had only moved about ${cm(m.value, stanceRef(c))} cm toward the target, so most of your weight stayed back.`,
    high: (m, c) => `At impact your hips had slid about ${cm(m.value, stanceRef(c))} cm toward the target, too far.`,
    fixLow: "Start the downswing by shifting your weight into your front foot, then turn. Hanging back causes hitting the ground first, thin shots and flicking at the ball.",
    fixHigh: "Turn around your front leg instead of sliding past it.",
  },
  finish: {
    name: "Finish balance", group: "strike", praise: "balance",
    show: (m, c) => (Math.abs(m.value) < 0.05 ? "Over front foot" : `~${cm(m.value, stanceRef(c))} cm ${m.value < 0 ? "behind" : "past"}`),
    ideal: () => "Standing tall over your front foot",
    good: "You finished balanced over your front foot.",
    low: () => "You finished with your weight still on your back foot.",
    high: () => "You fell past your front foot at the finish.",
    fixLow: "Turn all the way through until your chest faces the target and you're standing tall on your front foot.",
    fixHigh: "Swing at a speed where you can hold your finish for 3 seconds.",
  },
};

export const plainName = (key: string, fallback = key) => PLAIN[key]?.name ?? fallback;

export const isGood = (m: Metric) => (m.score ?? 0) >= 85;

export function plainValue(m: Metric, c: BodyCtx) {
  const p = PLAIN[m.key];
  return p ? p.show(m, c) : `${m.value}${m.unit}`;
}

export function plainIdeal(m: Metric, c?: BodyCtx) {
  const p = PLAIN[m.key];
  return p ? p.ideal(m.lo, m.hi, c) : m.idealText;
}

/** What the swing did, in plain words. */
export function said(m: Metric, c: BodyCtx) {
  const p = PLAIN[m.key];
  if (!p) return m.tip;
  if (isGood(m) || m.miss === 0) return p.good;
  return m.miss < 0 ? p.low(m, c) : p.high(m, c);
}

/** How to fix it, or "" when nothing needs fixing. */
export function fixFor(m: Metric) {
  const p = PLAIN[m.key];
  if (isGood(m) || m.miss === 0) return "";
  if (!p) return m.tip;
  return (m.miss < 0 ? p.fixLow : p.fixHigh) || "";
}

/** Fix text for a plan focus area, from its direction. */
export const fixForDir = (key: string, dir: "low" | "high") => (dir === "low" ? PLAIN[key]?.fixLow : PLAIN[key]?.fixHigh) ?? "";

/** The checks shown under "What matters most", in the user's order (speed goes after stance width). */
export const MATTERS = ["tempo", "stance", "slide", "head", "finish", "sway"] as const;

/** One plain sentence summing the swing up: praise first if any, then the main thing to fix. */
export function headline(metrics: Metric[], topFix: Metric | undefined, c: BodyCtx) {
  const goods = MATTERS.map((k) => metrics.find((m) => m.key === k)).filter((m): m is Metric => !!m && isGood(m)).slice(0, 2);
  const praise = goods.length ? `Good ${goods.map((m) => PLAIN[m.key].praise).join(" and ")}.` : "";
  const fix = topFix ? said(topFix, c) : "Everything that matters most was on target.";
  return [praise, fix].filter(Boolean).join(" ");
}

export const GROUPS: { id: Group; title: string; when: string; why: string }[] = [
  {
    id: "setup", title: "Setup", when: "Before you swing",
    why: "How you stand decides how well you can turn and where the bottom of your swing lands. A good setup does half the work before you move.",
  },
  {
    id: "turn", title: "Turn", when: "Taking the club back",
    why: "The backswing stores power. Turn your body like a spring winding up, without sliding sideways, at a smooth, unhurried pace.",
  },
  {
    id: "strike", title: "Strike & finish", when: "Hitting the ball and after",
    why: "This is where the shot is decided. Your weight moves onto your front foot, your head stays steady, and you finish balanced, facing the target.",
  },
];
