"use client";
import type { Analysis, Category, Metric } from "@/lib/types";
import { weightOf, WEIGHT_WORD } from "@/lib/scoring";

const CATS: Category[] = ["Setup", "Backswing", "Downswing", "Finish"];

export const band = (s: number) => (s >= 85 ? "good" : s >= 60 ? "ok" : "work");
export const BAND_WORD = { good: "On target", ok: "Close", work: "Work on it" } as const;
// Chips use fixed brand colours with dark text, so they read on white and on dark.
export const CHIP = { good: "bg-lime text-deep", ok: "bg-[#ffd166] text-deep", work: "bg-amber text-deep" } as const;
const BAR = { good: "bg-[#5fb83a]", ok: "bg-[#e0a800]", work: "bg-amber" } as const;

export function fmt(m: Metric) {
  if (m.unit === "°") return `${m.value}°`;
  if (m.unit.startsWith(":")) return `${m.value} : 1`;
  if (m.unit.startsWith("×")) return `${m.value}×`;
  return `${m.value > 0 ? "+" : ""}${m.value}`;
}

export const verdict = (s: number) => (s >= 85 ? "Strong swing" : s >= 60 ? "Solid, with a couple of things to fix" : "Plenty to work on");

/** The big lime number: Puttr's one loud element. */
export function BigScore({ score, label = "Swing score" }: { score: number; label?: string }) {
  return (
    <div className="flex flex-col items-start">
      <span className="score-xl" aria-label={`${label}: ${score} out of 100`}>{score}</span>
      <span className="mt-1 text-sm text-muted">{label} out of 100</span>
    </div>
  );
}

/** Small ring, used where space is tight. */
export function ScoreRing({ score, size = 64 }: { score: number; size?: number }) {
  const r = 50, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`Score ${score} out of 100`} className="shrink-0">
      <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="12" />
      <circle cx="60" cy="60" r={r} fill="none" strokeWidth="12" strokeLinecap="round" stroke="var(--lime)"
        strokeDasharray={`${(score / 100) * c} ${c}`} transform="rotate(-90 60 60)" />
      <text x="60" y="72" textAnchor="middle" fontSize="38" fontWeight="700" fill="currentColor">{score}</text>
    </svg>
  );
}

function Sources({ m }: { m: Metric }) {
  if (!m.sources?.length) return null;
  return (
    <p className="mt-1.5 text-xs text-muted">
      Based on{" "}
      {m.sources.map((src, i) => (
        <span key={src.url}>{i > 0 && (i === m.sources!.length - 1 ? " and " : ", ")}<a className="underline" href={src.url} target="_blank" rel="noreferrer">{src.label}</a></span>
      ))}
    </p>
  );
}

function Chip({ m }: { m: Metric }) {
  const b = band(m.score ?? 0);
  return (
    <span className="shrink-0 text-right">
      <span className={`inline-block rounded-full px-2.5 py-0.5 font-bold tabular-nums ${CHIP[b]}`}>{fmt(m)}</span>
      <span className="mt-0.5 block text-xs font-semibold text-muted">{BAND_WORD[b]}</span>
    </span>
  );
}

function Bar({ m }: { m: Metric }) {
  const s = m.score ?? 0;
  return (
    <div className="my-2 h-1.5 overflow-hidden rounded-full bg-surface" aria-hidden="true">
      <div className={`h-full rounded-full ${BAR[band(s)]}`} style={{ width: `${Math.max(5, s)}%` }} />
    </div>
  );
}

/** Full row: used for the things to work on. */
function FixRow({ m }: { m: Metric }) {
  return (
    <div className="border-t border-line py-4 first:border-t-0 first:pt-1">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold">{m.label} {m.estimate && <span className="pill" title="Estimated from a flat phone video">estimate</span>}</h3>
          <p className="text-sm text-muted">Ideal: {m.idealText}</p>
        </div>
        <Chip m={m} />
      </div>
      <Bar m={m} />
      <p className="text-[15px] leading-snug">{m.tip}</p>
      <Sources m={m} />
    </div>
  );
}

/** Compact row that opens for details: used for the full list of checks. */
function CheckRow({ m }: { m: Metric }) {
  return (
    <details className="group border-t border-line first:border-t-0">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-2 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2 font-semibold">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-90"><path d="M9 6l6 6-6 6" /></svg>
          {m.label}
        </span>
        <Chip m={m} />
      </summary>
      <div className="pb-4 pl-6">
        <p className="text-sm text-muted">Ideal: {m.idealText}{m.estimate ? " (estimated from a flat video)" : ""}</p>
        {m.score !== null && <p className="text-sm text-muted">{WEIGHT_WORD[weightOf(m.key)]} towards your score.</p>}
        <Bar m={m} />
        <p className="text-[15px] leading-snug">{m.tip}</p>
        <Sources m={m} />
      </div>
    </details>
  );
}

/** Checks below target, biggest effect on the score first (points missed × how much the check counts). */
const fixesOf = (a: Analysis) => a.metrics
  .filter((m) => m.score !== null && m.score < 85)
  .sort((x, y) => (100 - (y.score ?? 0)) * weightOf(y.key) - (100 - (x.score ?? 0)) * weightOf(x.key));

/** Page 1: the score, the key numbers and what to work on. */
export function ResultsSummary({ a }: { a: Analysis }) {
  const fixes = fixesOf(a);
  return (
    <>
      <section className="panel mb-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <BigScore score={a.overall} />
          <div className="min-w-[180px] flex-1">
            <h2 className="text-xl font-bold">{verdict(a.overall)}</h2>
            {fixes.length === 0 && <p className="mt-1 text-muted">Every check is on target or close.</p>}
            {fixes.length > 0 && (
              <p className="mt-1 text-muted">Biggest gains: <span className="font-semibold text-ink">{fixes.slice(0, 2).map((w) => w.label.toLowerCase()).join(" and ")}</span>.</p>
            )}
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white/[0.08] p-3"><dt className="text-xs text-muted">Tempo</dt><dd className="text-lg font-bold tabular-nums">{a.tempoRatio} : 1</dd></div>
          <div className="rounded-2xl bg-white/[0.08] p-3"><dt className="text-xs text-muted">Hand speed</dt><dd className="text-lg font-bold tabular-nums text-cyan">{a.handSpeedKmh} <span className="text-xs font-semibold">km/h</span></dd></div>
          <div className="rounded-2xl bg-white/[0.08] p-3"><dt className="text-xs text-muted">Club speed (est.)</dt><dd className="text-lg font-bold tabular-nums text-cyan">~{a.clubSpeedKmh} <span className="text-xs font-semibold">km/h</span></dd></div>
        </dl>
      </section>
      {fixes.length > 0 && (
        <section className="card">
          <h2 className="mb-1 text-xl font-bold">Work on these</h2>
          {fixes.map((m) => <FixRow key={m.key} m={m} />)}
        </section>
      )}
    </>
  );
}

/** Page 2: every check, tap to open. */
export function ResultsChecks({ a }: { a: Analysis }) {
  return (
    <>
      <section className="card">
        <h2 className="text-xl font-bold">All {a.metrics.length} checks</h2>
        <p className="mb-3 text-sm text-muted">Tap a check to see the ideal, a tip and where it comes from.</p>
        <details className="group rounded-2xl bg-black/[0.04] px-4">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-90"><path d="M9 6l6 6-6 6" /></svg>
            How your score works
          </summary>
          <div className="space-y-2 pb-4 text-[15px] leading-snug">
            <p>Each check scores out of 100: 100 inside the ideal range, dropping the further outside it you are.</p>
            <p>Your score is an average where the checks that decide the shot count more:</p>
            <ul className="space-y-1 text-sm">
              <li><b>Counts most (×3):</b> weight shift at impact, tempo.</li>
              <li><b>Counts more (×2):</b> finish balance, stance width, head movement, hip sway.</li>
              <li><b>Counts less (×1):</b> the other setup checks, lead arm, swing arc, and the turn angles a front-on camera can only estimate.</li>
            </ul>
            <p className="text-sm text-muted">The score rates your body movement, not where the ball went, so a good shot can still score lower if your form was off.</p>
          </div>
        </details>
        {CATS.map((c) => {
          const ms = a.metrics.filter((m) => m.category === c);
          if (!ms.length) return null;
          return (
            <div key={c} className="mt-3">
              <h3 className="mb-1 text-sm font-semibold text-muted">{c}</h3>
              <div>{ms.map((m) => <CheckRow key={m.key} m={m} />)}</div>
            </div>
          );
        })}
      </section>
      <p className="mt-3 text-sm text-muted">
        Turn angles and speeds are estimates from a flat phone video. They&apos;re best for tracking your own progress, not as exact lab numbers.
      </p>
    </>
  );
}
