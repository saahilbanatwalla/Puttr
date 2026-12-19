// Pure swing-analysis maths. No browser APIs, so it can be tested in Node.
// Works on a face-on video (camera facing the golfer, ball between the feet).
import type { Analysis, Club, Frame, Hand, Metric, Category, Phases, Pt } from "./types";
import { S, type Source } from "./sources";
import { weightedOverall } from "./scoring";
import { plainName } from "./plain";

// MediaPipe pose landmark indices (person's own left/right).
const NOSE = 0, L_EAR = 7, R_EAR = 8, L_SH = 11, R_SH = 12, L_EL = 13, R_EL = 14,
  L_WR = 15, R_WR = 16, L_HIP = 23, R_HIP = 24, L_ANK = 27, R_ANK = 28;

const CORE = [L_SH, R_SH, L_WR, R_WR, L_HIP, R_HIP];

type V = { x: number; y: number };
const mid = (a: V, b: V): V => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: V, b: V) => Math.hypot(a.x - b.x, a.y - b.y);
const deg = (r: number) => (r * 180) / Math.PI;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

function angleAt(a: V, b: V, c: V) {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };
  const cos = (v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y) || 1);
  return deg(Math.acos(clamp(cos, -1, 1)));
}

function smooth(xs: number[], w = 1) {
  return xs.map((_, i) => {
    let s = 0, n = 0;
    for (let j = Math.max(0, i - w); j <= Math.min(xs.length - 1, i + w); j++) { s += xs[j]; n++; }
    return s / n;
  });
}

export class SwingError extends Error {}

type Side = { sh: number; el: number; wr: number; hip: number; ank: number };
function sides(hand: Hand): { lead: Side; trail: Side } {
  const left: Side = { sh: L_SH, el: L_EL, wr: L_WR, hip: L_HIP, ank: L_ANK };
  const right: Side = { sh: R_SH, el: R_EL, wr: R_WR, hip: R_HIP, ank: R_ANK };
  // A right-handed golfer's lead (target-side) arm is the left one.
  return hand === "right" ? { lead: left, trail: right } : { lead: right, trail: left };
}

// ---- Ideal ranges and coaching copy ---------------------------------------

type Spec = {
  label: string; category: Category; unit: string; tol: number;
  range: (club: Club) => [number, number];
  ideal: (lo: number, hi: number) => string;
  low: string; high: string; good: string; estimate?: boolean; decimals?: number;
  sources: Source[];
};

const r = (n: number, d = 0) => Number(n.toFixed(d));

export const SPECS: Record<string, Spec> = {
  stance: {
    label: "Stance width", category: "Setup", unit: "× shoulders", tol: 0.35, decimals: 2,
    range: (c) => ({ driver: [1.25, 1.6], wood: [1.15, 1.5], iron: [1.0, 1.35], wedge: [0.85, 1.15] } as Record<Club, [number, number]>)[c],
    ideal: (lo, hi) => `${lo}–${hi}× shoulder width`,
    low: "Your feet are close together for this club, which makes it hard to turn and stay balanced. Widen your stance a little.",
    high: "Your stance is wide for this club, which limits your hip turn. Bring your feet in slightly.",
    good: "Good base for this club.",
    sources: [S.porzak, S.gmStance],
  },
  shoulderTilt: {
    label: "Shoulder tilt at address", category: "Setup", unit: "°", tol: 8,
    range: (c) => (c === "driver" ? [6, 16] : [3, 13]),
    ideal: (lo, hi) => `Trail shoulder ${lo}–${hi}° lower`,
    low: "Your shoulders are too level. Let your trail shoulder sit lower, since your trail hand is lower on the grip.",
    high: "Your trail shoulder is dropped a lot, which can lead to hitting up or fat shots. Level your shoulders a touch.",
    good: "Natural shoulder tilt.",
    sources: [S.gdTilt],
  },
  spineTilt: {
    label: "Spine tilt away from target", category: "Setup", unit: "°", tol: 8,
    range: (c) => (c === "driver" ? [4, 15] : [1, 10]),
    ideal: (lo, hi) => `${lo}–${hi}° away from target`,
    low: "Your upper body leans toward the target at address, which often causes a steep, choppy swing. Tilt slightly away from the target.",
    high: "You're leaning well back at address, which tends to cause fat and thin shots. Stack your chest more over the ball.",
    good: "Upper body well set behind the ball.",
    sources: [S.titleistTilt, S.golfTilt15],
  },
  weight: {
    label: "Weight centre at address", category: "Setup", unit: "", tol: 0.15, decimals: 2,
    range: (c) => (c === "driver" ? [-0.12, 0.04] : [-0.08, 0.1]),
    ideal: () => "Hips centred between the feet",
    low: "Your hips sit toward your trail foot at address. Centre your weight between your feet.",
    high: "Your hips are shifted toward the target at address. Centre your weight before you start.",
    good: "Weight nicely centred.",
    sources: [S.mgsPressure],
  },
  tempo: {
    label: "Tempo", category: "Backswing", unit: ": 1", tol: 1.2, decimals: 1,
    range: () => [2.6, 3.4],
    ideal: () => "About 3 : 1, backswing to downswing",
    low: "Your backswing is rushed compared with your downswing. Slow the takeaway and let the club reach the top.",
    high: "Your downswing is slow compared with your backswing. Keep a smooth backswing, then accelerate through the ball.",
    good: "Tour-like rhythm.",
    sources: [S.tourTempo, S.garminTempo],
  },
  shoulderTurn: {
    label: "Shoulder turn at top", category: "Backswing", unit: "°", tol: 25, estimate: true,
    range: () => [80, 90],
    ideal: () => "80–90° (tour model is about 90°)",
    low: "Your shoulders aren't turning fully, which costs you power and often causes an arm-only swing. Turn your trail shoulder behind you.",
    high: "Big shoulder turn.",
    good: "Full shoulder turn.",
    sources: [S.pgaXFactor, S.golfNumbers],
  },
  hipTurn: {
    label: "Hip turn at top", category: "Backswing", unit: "°", tol: 20, estimate: true,
    range: () => [40, 60],
    ideal: () => "40–60° (tour model is about 45°)",
    low: "Your hips are very restricted, which can strain your back and shorten your turn. Let your trail hip turn back a little more.",
    high: "Your hips over-rotate in the backswing, so you lose the stretch that creates speed. Keep some flex in your trail knee.",
    good: "Hips turning the right amount.",
    sources: [S.pgaXFactor, S.golfNumbers, S.mcLean],
  },
  xFactor: {
    label: "Shoulder–hip separation", category: "Backswing", unit: "°", tol: 20, estimate: true,
    range: () => [30, 55],
    ideal: () => "30–55° (X-factor)",
    low: "Your shoulders and hips turn together, so there's little stretch to unwind. Turn your shoulders more than your hips.",
    high: "Very large separation between shoulders and hips. Coaches warn this loads the lower back, so let your hips turn a little more.",
    good: "Good coil between your upper and lower body.",
    sources: [S.pgaXFactor, S.tpiX],
  },
  sway: {
    label: "Hip sway in backswing", category: "Backswing", unit: "", tol: 0.15, decimals: 2,
    range: () => [-0.05, 0.12],
    ideal: () => "Under 0.12 of stance width",
    low: "Your hips slide toward the target in the backswing (a reverse pivot). Turn your hips over your trail foot instead.",
    high: "Your hips slide away from the target instead of turning, which makes contact inconsistent. Turn around a steady trail leg.",
    good: "Stable, centred pivot.",
    sources: [S.golftecSway, S.gmSway2026],
  },
  head: {
    label: "Head movement", category: "Downswing", unit: "", tol: 0.25, decimals: 2,
    range: () => [0, 0.25],
    ideal: () => "Under 0.25 of shoulder width",
    low: "",
    high: "Your head drifts a lot between address and impact, which moves the low point of your swing. Coaches now say keep it steady, not frozen: let it rotate a little, but stop it sliding.",
    good: "Steady head with room to rotate.",
    sources: [S.yarwoodHead, S.roseShadow],
  },
  leadArm: {
    label: "Lead arm at top", category: "Backswing", unit: "°", tol: 30,
    range: () => [155, 180],
    ideal: () => "155–180° (fairly straight)",
    low: "Your lead arm bends a lot at the top, which shrinks your arc and makes it harder to repeat. Keep it extended without locking it.",
    high: "",
    good: "Nicely extended lead arm.",
    sources: [S.gmArmband],
  },
  arc: {
    label: "Swing arc width", category: "Backswing", unit: "×", tol: 0.25, decimals: 2,
    range: () => [0.95, 1.35],
    ideal: () => "At least 0.95× your address reach",
    low: "Your hands stay close to your body in the takeaway, which narrows your arc and costs speed. Push the club back wide and low.",
    high: "Very wide takeaway. Make sure your arms aren't pulling away from your body.",
    good: "Wide, powerful arc.",
    sources: [S.maliziaWidth, S.golftecTakeaway],
  },
  slide: {
    label: "Weight shift at impact", category: "Downswing", unit: "", tol: 0.2, decimals: 2,
    range: (c) => (c === "driver" ? [0.04, 0.3] : [0.08, 0.35]),
    ideal: () => "Hips 0.08–0.35 of stance width toward target",
    low: "Your weight is hanging back at impact, which leads to thin, fat or flipped shots. Shift into your lead side as you start down.",
    high: "Your hips slide too far toward the target. Rotate around your lead leg instead of drifting.",
    good: "Solid shift into your lead side.",
    sources: [S.golftecSway, S.mgsPressure],
  },
  finish: {
    label: "Finish balance", category: "Finish", unit: "", tol: 0.3, decimals: 2,
    range: () => [-0.25, 0.15],
    ideal: () => "Hips stacked over the lead foot",
    low: "You finish with your weight back on your trail side. Rotate all the way through to a tall finish over your lead foot.",
    high: "Your body falls past your lead foot at the finish. Swing at a speed you can hold for 3 seconds.",
    good: "Balanced finish.",
    sources: [S.mgsFinish],
  },
};

function score(value: number, lo: number, hi: number, tol: number) {
  if (value >= lo && value <= hi) return 100;
  const off = value < lo ? lo - value : value - hi;
  return Math.round(clamp(100 - (off / tol) * 100, 0, 100));
}

function makeMetric(key: string, value: number, club: Club): Metric {
  const s = SPECS[key];
  const [lo, hi] = s.range(club);
  const v = r(value, s.decimals ?? 0);
  const miss: -1 | 0 | 1 = v < lo ? -1 : v > hi ? 1 : 0;
  const tip = miss === 0 ? s.good : miss < 0 ? s.low || s.good : s.high || s.good;
  return {
    key, label: plainName(key, s.label), category: s.category, value: v, unit: s.unit, lo, hi,
    score: score(v, lo, hi, s.tol), miss, idealText: s.ideal(lo, hi), tip, estimate: s.estimate,
    sources: s.sources,
  };
}

const CLUB_FACTOR: Record<Club, number> = { driver: 4.0, wood: 3.8, iron: 3.5, wedge: 3.2 };

// ---- Main entry --------------------------------------------------------------

export function analyseFrames(
  frames: Frame[],
  opts: { hand: Hand; club: Club; heightCm: number; width: number; height: number },
): Analysis {
  const F = frames.filter(
    (f): f is { t: number; lm: Pt[] } => !!f.lm && CORE.every((i) => (f.lm as Pt[])[i].v > 0.3),
  );
  if (F.length < 15) throw new SwingError("We couldn't see your body clearly. Make sure your whole body is in the frame and well lit.");

  const { lead, trail } = sides(opts.hand);
  const P = (i: number, k: number) => F[i].lm[k];

  // Hands = midpoint of both wrists, smoothed.
  const hx = smooth(F.map((f) => (f.lm[L_WR].x + f.lm[R_WR].x) / 2));
  const hy = smooth(F.map((f) => (f.lm[L_WR].y + f.lm[R_WR].y) / 2));
  const H = (i: number): V => ({ x: hx[i], y: hy[i] });

  // Body size in pixels (nose to ankles) from the first frames.
  const head = (i: number): V => {
    const a = P(i, L_EAR), b = P(i, R_EAR);
    return a.v > 0.4 && b.v > 0.4 ? mid(a, b) : P(i, NOSE);
  };
  const first = F.slice(0, Math.min(6, F.length)).map((_, i) => i);
  const bodyPx = median(first.map((i) => mid(P(i, L_ANK), P(i, R_ANK)).y - P(i, NOSE).y));
  if (!(bodyPx > 50)) throw new SwingError("Your body looks too small or cut off in the video. Stand further back so your head and feet are both in the frame.");

  // ---- Find the key positions ----
  const ref: V = { x: median(first.map((i) => hx[i])), y: median(first.map((i) => hy[i])) };
  let takeaway = first.length - 1;
  for (let i = 0; i < F.length; i++) {
    if (dist(H(i), ref) > 0.05 * bodyPx) {
      // Walk back to the moment the hands first left address.
      let j = i;
      while (j > 0 && dist(H(j - 1), ref) > 0.012 * bodyPx) j--;
      takeaway = Math.max(0, j - 1);
      break;
    }
  }
  let high = -1;
  for (let i = takeaway; i < F.length; i++) if (hy[i] < ref.y - 0.3 * bodyPx) { high = i; break; }
  if (high < 0) throw new SwingError("We couldn't find a full backswing. Start the clip at address, film the whole swing, and make sure your hands stay in the frame.");
  let back = -1;
  for (let i = high; i < F.length; i++) if (hy[i] > ref.y - 0.12 * bodyPx) { back = i; break; }
  if (back < 0) throw new SwingError("The clip seems to end before impact. Keep recording until you reach your finish.");

  let top = takeaway;
  for (let i = takeaway; i < back; i++) if (hy[i] < hy[top]) top = i;
  let rise = F.length;
  for (let i = back; i < F.length; i++) if (hy[i] < ref.y - 0.15 * bodyPx) { rise = i; break; }
  // Impact = hands back closest to where they were at address.
  let impact = back;
  for (let i = top; i < rise; i++) if (dist(H(i), ref) < dist(H(impact), ref)) impact = i;
  const tImpact = F[impact].t;
  let finish = F.length - 1;
  for (let i = impact; i < F.length; i++) if (F[i].t >= tImpact + 0.9) { finish = i; break; }

  // Address = median of the still frames before takeaway.
  const addrIdx = first.filter((i) => i <= Math.max(takeaway, 0));
  const A = (k: number): V => ({ x: median(addrIdx.map((i) => P(i, k).x)), y: median(addrIdx.map((i) => P(i, k).y)) });
  const address = addrIdx[addrIdx.length - 1] ?? 0;

  const aLeadSh = A(lead.sh), aTrailSh = A(trail.sh), aLeadHip = A(lead.hip), aTrailHip = A(trail.hip);
  const aLeadAnk = A(lead.ank), aTrailAnk = A(trail.ank);
  const tdir = Math.sign(aLeadHip.x - aTrailHip.x) || 1; // +1 if target is to image-right
  const shW = Math.abs(aLeadSh.x - aTrailSh.x) || dist(aLeadSh, aTrailSh);
  const hipW = Math.abs(aLeadHip.x - aTrailHip.x) || dist(aLeadHip, aTrailHip);
  const stanceW = Math.abs(aLeadAnk.x - aTrailAnk.x);
  const stanceMid = mid(aLeadAnk, aTrailAnk);
  const aHip = mid(aLeadHip, aTrailHip);
  const aSh = mid(aLeadSh, aTrailSh);
  const aHead = mean(addrIdx.map((i) => head(i).x));
  const aHeadY = mean(addrIdx.map((i) => head(i).y));
  const sW = Math.max(stanceW, 1);

  const metrics: Metric[] = [];
  const add = (k: string, v: number) => { if (Number.isFinite(v)) metrics.push(makeMetric(k, v, opts.club)); };

  // Setup
  add("stance", stanceW / shW);
  add("shoulderTilt", deg(Math.atan2(aTrailSh.y - aLeadSh.y, Math.abs(aLeadSh.x - aTrailSh.x))));
  add("spineTilt", deg(Math.atan2(-(aSh.x - aHip.x) * tdir, aHip.y - aSh.y)));
  add("weight", ((aHip.x - stanceMid.x) * tdir) / sW);

  // Tempo
  const back_t = F[top].t - F[takeaway].t;
  const down_t = F[impact].t - F[top].t;
  const tempo = down_t > 0 ? back_t / down_t : NaN;
  add("tempo", tempo);

  // Turns (face-on foreshortening of shoulder and hip lines)
  const turn = (a: number, b: number, w0: number) => deg(Math.acos(clamp(Math.abs(P(top, a).x - P(top, b).x) / w0, 0, 1)));
  const shTurn = turn(lead.sh, trail.sh, shW);
  const hipTurn = turn(lead.hip, trail.hip, hipW);
  add("shoulderTurn", shTurn);
  add("hipTurn", hipTurn);
  add("xFactor", shTurn - hipTurn);

  // Sway during backswing (positive = away from target)
  // Signed: positive = hips slide away from the target, negative = toward it (reverse pivot).
  // Keep whichever direction moved furthest.
  let sway = 0;
  for (let i = takeaway; i <= top; i++) {
    const hm = mid(P(i, L_HIP), P(i, R_HIP));
    const v = (-(hm.x - aHip.x) * tdir) / sW;
    if (Math.abs(v) > Math.abs(sway)) sway = v;
  }
  add("sway", sway);
  add("leadArm", angleAt(P(top, lead.sh), P(top, lead.el), P(top, lead.wr)));

  // Arc width: how far the hands travel from the chest in the backswing vs address
  const reach0 = dist(ref, aSh) || 1;
  let reach = 0;
  for (let i = takeaway; i <= top; i++) reach = Math.max(reach, dist(H(i), mid(P(i, L_SH), P(i, R_SH))));
  add("arc", reach / reach0);

  // Head movement address → impact
  let headMove = 0;
  for (let i = takeaway; i <= impact; i++) {
    const h = head(i);
    headMove = Math.max(headMove, Math.hypot(h.x - aHead, h.y - aHeadY) / shW);
  }
  add("head", headMove);

  // Weight shift at impact and finish balance
  const iHip = mid(P(impact, L_HIP), P(impact, R_HIP));
  add("slide", ((iHip.x - aHip.x) * tdir) / sW);
  const fHip = mid(P(finish, L_HIP), P(finish, R_HIP));
  add("finish", ((fHip.x - P(finish, lead.ank).x) * tdir) / sW);

  // Speed (estimates): pixels → metres from the golfer's height
  const mPerPx = ((opts.heightCm / 100) * 0.87) / bodyPx;
  let peak = 0;
  for (let i = Math.max(top, 1); i <= Math.min(impact + 1, F.length - 1); i++) {
    const dt = F[i].t - F[i - 1].t;
    if (dt > 0) peak = Math.max(peak, (dist(H(i), H(i - 1)) * mPerPx) / dt);
  }
  const handKmh = peak * 3.6;
  const clubKmh = handKmh * CLUB_FACTOR[opts.club];

  const overall = weightedOverall(metrics);

  const phases: Phases = { address, takeaway, top, impact, finish };
  const phaseTimes = Object.fromEntries(Object.entries(phases).map(([k, i]) => [k, F[i].t])) as Phases;

  const path: [number, number][] = [];
  const step = Math.max(1, Math.ceil((finish - takeaway + 1) / 120));
  for (let i = takeaway; i <= finish; i += step) path.push([r(hx[i] / opts.width, 4), r(hy[i] / opts.height, 4)]);

  return {
    metrics, overall, phases, phaseTimes, handPath: path,
    handSpeedKmh: r(handKmh), clubSpeedKmh: r(clubKmh), tempoRatio: r(tempo, 1),
  };
}
