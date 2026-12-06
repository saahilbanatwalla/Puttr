"use client";
import type { Club, Hand } from "@/lib/types";

/*
  Framing guide drawn over the live camera preview (it is not recorded).
  The camera faces the golfer, so a right-hander's target side (lead foot) appears on the right of the picture.
  Ball position by club follows common coaching guidance: irons and wedges in the middle of the stance,
  woods a little forward, driver just inside the lead heel.
*/
const BALL: Record<Club, { offset: number; label: string }> = {
  wedge: { offset: 0, label: "Ball: middle of stance" },
  iron: { offset: 0, label: "Ball: middle of stance" },
  wood: { offset: 0.05, label: "Ball: a little forward of middle" },
  driver: { offset: 0.11, label: "Ball: inside your lead heel" },
};
const STANCE: Record<Club, number> = { wedge: 0.09, iron: 0.11, wood: 0.12, driver: 0.14 };

export default function CameraGuide({ aspect, club, hand }: { aspect: number; club: Club; hand: Hand }) {
  const W = 1000;
  const H = W / aspect;
  const top = H * 0.06, feetY = H * 0.88, fh = feetY - top;
  const fw = Math.min(W * 0.7, fh * 0.62);
  const cx = W / 2;
  const fwd = hand === "right" ? 1 : -1; // which way is the target in the picture
  const half = STANCE[club] * fh;
  const ballX = cx + fwd * BALL[club].offset * fh;
  const leadX = cx + fwd * half, trailX = cx - fwd * half;
  const r = Math.max(12, W * 0.02);
  const fs = W * 0.05; // about 16px on a phone-sized preview
  const halo = { stroke: "rgba(0,0,0,0.55)", strokeWidth: 9, strokeLinecap: "round" as const };
  const label = { fontWeight: 700, stroke: "rgba(11,37,19,0.9)", strokeWidth: fs * 0.22, paintOrder: "stroke" as const, strokeLinejoin: "round" as const };
  const footW = W * 0.1, footH = W * 0.045;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full" role="img"
      aria-label={`Framing guide. Stand inside the outline with your feet on the line. ${BALL[club].label}.`}>
      {/* stand-here outline: dark halo underneath so it shows on light and dark backgrounds */}
      <rect x={cx - fw / 2} y={top} width={fw} height={fh + H * 0.03} rx={fw * 0.18} fill="none" {...halo} />
      <rect x={cx - fw / 2} y={top} width={fw} height={fh + H * 0.03} rx={fw * 0.18}
        fill="none" stroke="white" strokeWidth={5} strokeDasharray="22 14" />

      {/* head zone */}
      <circle cx={cx} cy={top + fh * 0.09} r={fh * 0.065} fill="none" {...halo} strokeWidth={7} />
      <circle cx={cx} cy={top + fh * 0.09} r={fh * 0.065} fill="none" stroke="white" strokeWidth={4} strokeDasharray="10 8" />
      <text x={cx} y={top + fh * 0.09 + fs * 0.35} textAnchor="middle" fontSize={fs * 0.8} fill="white" {...label}>Head</text>

      {/* feet line and stance marks */}
      <line x1={cx - fw / 2 + 24} x2={cx + fw / 2 - 24} y1={feetY} y2={feetY} {...halo} />
      <line x1={cx - fw / 2 + 24} x2={cx + fw / 2 - 24} y1={feetY} y2={feetY} stroke="white" strokeWidth={5} strokeLinecap="round" />
      {[trailX, leadX].map((x, i) => (
        <g key={i}>
          <rect x={x - footW / 2} y={feetY - footH / 2} width={footW} height={footH} rx={footH / 2}
            fill="rgba(111,227,240,0.35)" stroke="#0b2513" strokeWidth={8} />
          <rect x={x - footW / 2} y={feetY - footH / 2} width={footW} height={footH} rx={footH / 2}
            fill="rgba(111,227,240,0.35)" stroke="#6fe3f0" strokeWidth={4} />
          <text x={x} y={feetY + footH / 2 + fs * 1.05} textAnchor="middle" fontSize={fs * 0.72} fill="#6fe3f0" {...label}>
            {i === 0 ? "Trail" : "Lead"}
          </text>
        </g>
      ))}

      {/* ball marker */}
      <circle cx={ballX} cy={feetY - footH * 0.9} r={r * 2.1} fill="none" stroke="#0b2513" strokeWidth={7} />
      <circle cx={ballX} cy={feetY - footH * 0.9} r={r * 2.1} fill="none" stroke="#c8f94a" strokeWidth={4} strokeDasharray="8 6" />
      <circle cx={ballX} cy={feetY - footH * 0.9} r={r} fill="#c8f94a" stroke="#0b2513" strokeWidth={4} />
      <text x={ballX} y={feetY - footH * 0.9 - r * 2.1 - fs * 0.35} textAnchor="middle" fontSize={fs} fill="#c8f94a" {...label}>Ball</text>
    </svg>
  );
}

export const ballLabel = (club: Club) => BALL[club].label;
