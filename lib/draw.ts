"use client";
// Canvas drawing for the skeleton overlay and the swing-arc trail.

const BONES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [27, 29], [28, 30],
];

/** pts = flat [x0,y0,x1,y1,...] normalised 0–1. */
export function drawSkeleton(ctx: CanvasRenderingContext2D, pts: number[], W: number, H: number) {
  const P = (i: number) => [pts[i * 2] * W, pts[i * 2 + 1] * H];
  const lw = Math.max(2, W / 220);
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = lw;
  ctx.beginPath();
  for (const [a, b] of BONES) {
    const [x1, y1] = P(a), [x2, y2] = P(b);
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  }
  ctx.stroke();
  ctx.fillStyle = "#c8f94a";
  for (const i of [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) {
    const [x, y] = P(i);
    ctx.beginPath(); ctx.arc(x, y, lw * 1.6, 0, Math.PI * 2); ctx.fill();
  }
}

/** path = [[x,y],...] normalised 0–1. upTo = how many points to draw. */
export function drawArc(ctx: CanvasRenderingContext2D, path: [number, number][], W: number, H: number, upTo = path.length) {
  if (path.length < 2) return;
  const n = Math.max(2, Math.min(upTo, path.length));
  ctx.lineWidth = Math.max(3, W / 140);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (let i = 1; i < n; i++) {
    const u = i / path.length;
    ctx.strokeStyle = `hsla(${187 - 112 * u}, 88%, 64%, 0.95)`;
    ctx.beginPath();
    ctx.moveTo(path[i - 1][0] * W, path[i - 1][1] * H);
    ctx.lineTo(path[i][0] * W, path[i][1] * H);
    ctx.stroke();
  }
}

export function nearestIndex(times: number[], t: number) {
  let lo = 0, hi = times.length - 1;
  if (hi < 0) return -1;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (times[m] < t) lo = m + 1; else hi = m;
  }
  if (lo > 0 && Math.abs(times[lo - 1] - t) < Math.abs(times[lo] - t)) return lo - 1;
  return lo;
}
