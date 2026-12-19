"use client";
import type { Analysis, Category, Metric } from "@/lib/types";
import { useMemo } from "react";
import { weightOf, WEIGHT_WORD } from "@/lib/scoring";
import { bodyCtx, fixFor, GROUPS, headline, isGood, MATTERS, PLAIN, plainIdeal, plainName, plainValue, said, type BodyCtx } from "@/lib/plain";
import { loadProfile } from "@/lib/db";
import { drillFor } from "@/lib/plan";

const CATS: Category[] = ["Setup", "Backswing", "Downswing", "Finish"];

export const band = (s: number) => (s >= 85 ? "good" : s >= 60 ? "ok" : "work");
export const BAND_WORD = { good: "Spot on", ok: "A little off", work: "Work on it" } as const;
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

/** Rough body sizes for this swing, so fractions can be shown in cm. */
function useBody(a: Analysis) {
  return useMemo(() => bodyCtx(a.metrics, typeof window === "undefined" ? 175 : loadProfile().heightCm), [a.metrics]);
}

function Chip({ m, c }: { m: Metric; c: BodyCtx }) {
  const b = band(m.score ?? 0);
  return (
    <span className="shrink-0 text-right">
      <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 font-bold tabular-nums ${CHIP[b]}`}>{plainValue(m, c)}</span>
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

const Est = ({ m }: { m: Metric }) => (m.estimate ? <span className="pill ml-1" title="Estimated from a flat phone video">estimate</span> : null);

/** Full row: used for the things to work on. The first one is "Start here", with a drill. */
function FixRow({ m, c, first }: { m: Metric; c: BodyCtx; first?: boolean }) {
  const drill = first ? drillFor(m.key, m.miss < 0 ? "low" : "high") : undefined;
  return (
    <div className="border-t border-line py-4 first:border-t-0 first:pt-1">
      {first && <p className="mb-1.5 inline-block rounded-full bg-deep px-2.5 py-0.5 text-xs font-bold text-lime">Start here</p>}
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-bold">{plainName(m.key, m.label)}<Est m={m} /></h3>
        <Chip m={m} c={c} />
      </div>
      <Bar m={m} />
      <p className="text-[15px] leading-snug">{said(m, c)}</p>
      {fixFor(m) && <p className="mt-1.5 text-[15px] leading-snug"><b>Fix:</b> {fixFor(m)}</p>}
      {drill && (
        <div className="mt-3 rounded-2xl bg-black/[0.04] p-3">
          <p className="font-semibold">Try this: {drill.name}</p>
          <p className="text-sm leading-snug">{drill.how}</p>
          <p className="mt-1 text-xs text-muted">{drill.reps}. <a className="underline" href={drill.source.url} target="_blank" rel="noreferrer">From {drill.source.label}</a></p>
        </div>
      )}
      <p className="mt-1.5 text-xs text-muted">Ideal: {plainIdeal(m, c)}</p>
      <Sources m={m} />
    </div>
  );
}

/** Compact row that opens for details: used for the full list of checks. */
function CheckRow({ m, c }: { m: Metric; c: BodyCtx }) {
  const fix = fixFor(m);
  return (
    <details className="group border-t border-line first:border-t-0">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-2 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2 font-semibold">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-90"><path d="M9 6l6 6-6 6" /></svg>
          <span>{plainName(m.key, m.label)}<Est m={m} /></span>
        </span>
        <Chip m={m} c={c} />
      </summary>
      <div className="pb-4 pl-6">
        <p className="text-[15px] leading-snug">{said(m, c)}</p>
        {fix && <p className="mt-1.5 text-[15px] leading-snug"><b>Fix:</b> {fix}</p>}
        <Bar m={m} />
        <p className="text-xs text-muted">Ideal: {plainIdeal(m, c)}{m.score !== null ? `. ${WEIGHT_WORD[weightOf(m.key)]} towards your score.` : ""}</p>
        <Sources m={m} />
      </div>
    </details>
  );
}

/** Checks below target, biggest effect on the score first (points missed × how much the check counts). */
const fixesOf = (a: Analysis) => a.metrics
  .filter((m) => m.score !== null && m.score < 85)
  .sort((x, y) => (100 - (y.score ?? 0)) * weightOf(y.key) - (100 - (x.score ?? 0)) * weightOf(x.key));

/** One row in "What matters most". */
function MatterRow({ name, value, line, chip }: { name: string; value: string; line: string; chip?: keyof typeof CHIP }) {
  return (
    <li className="border-t border-line py-3 first:border-t-0 first:pt-1">
      <div className="flex items-start justify-between gap-3">
        <span className="font-semibold">{name}</span>
        <span className="shrink-0 text-right">
          <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 font-bold tabular-nums ${chip ? CHIP[chip] : "bg-[#d7f6f9] text-deep"}`}>{value}</span>
          {chip && <span className="mt-0.5 block text-xs font-semibold text-muted">{BAND_WORD[chip]}</span>}
        </span>
      </div>
      <p className="mt-0.5 text-sm leading-snug text-muted">{line}</p>
    </li>
  );
}

/** Page 1: score and one-line summary, what to work on, then what matters most. */
export function ResultsSummary({ a }: { a: Analysis }) {
  const c = useBody(a);
  const fixes = fixesOf(a);
  const get = (k: string) => a.metrics.find((m) => m.key === k);
  const rows = MATTERS.map(get).filter((m): m is Metric => !!m);
  return (
    <>
      <section className="panel mb-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <BigScore score={a.overall} />
          <div className="min-w-[180px] flex-1">
            <h2 className="text-xl font-bold">{verdict(a.overall)}</h2>
            <p className="mt-1 text-[15px] leading-snug text-white/85">{headline(a.metrics, fixes[0], c)}</p>
          </div>
        </div>
      </section>
      {fixes.length > 0 ? (
        <section className="card mb-4">
          <h2 className="mb-1 text-xl font-bold">Work on these</h2>
          {fixes.map((m, i) => <FixRow key={m.key} m={m} c={c} first={i === 0} />)}
        </section>
      ) : (
        <section className="card mb-4"><p className="text-[15px]">Nothing needs fixing on this swing. Keep the same feel.</p></section>
      )}
      <section className="card">
        <h2 className="text-xl font-bold">What matters most</h2>
        <p className="mb-2 text-sm text-muted">These six decide most of your score. Speed is shown but doesn&apos;t count towards it.</p>
        <ul>
          {rows.slice(0, 2).map((m) => <MatterRow key={m.key} name={plainName(m.key)} value={plainValue(m, c)} line={said(m, c)} chip={band(m.score ?? 0)} />)}
          <MatterRow name="Hand and club speed" value={`${a.handSpeedKmh} / ~${a.clubSpeedKmh} km/h`}
            line="How fast your hands and the clubhead were moving at impact. Club speed is estimated from your hand speed." />
          {rows.slice(2).map((m) => <MatterRow key={m.key} name={plainName(m.key)} value={plainValue(m, c)} line={said(m, c)} chip={band(m.score ?? 0)} />)}
        </ul>
      </section>
    </>
  );
}

/** Page 2: the three key moves of a golf swing, and how this swing did at each. */
export function ResultsKeyMoves({ a }: { a: Analysis }) {
  const c = useBody(a);
  return (
    <>
      <p className="mb-3 px-1 text-[15px] leading-snug text-white/85">
        Every swing has three key moves. Here&apos;s what each one is for and how yours went. <b>Front</b> means the side nearer the target; <b>back</b> is the side away from it.
      </p>
      {GROUPS.map((g) => {
        const ms = a.metrics.filter((m) => PLAIN[m.key]?.group === g.id && m.score !== null);
        if (!ms.length) return null;
        const w = ms.reduce((t, m) => t + weightOf(m.key), 0);
        const avg = ms.reduce((t, m) => t + (m.score ?? 0) * weightOf(m.key), 0) / w;
        const b = band(avg);
        const off = ms.filter((m) => !isGood(m)).length;
        return (
          <section key={g.id} className="card mb-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-muted">{g.when}</p>
                <h2 className="text-xl font-bold">{g.title}</h2>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm font-bold ${CHIP[b]}`}>{BAND_WORD[b]}</span>
            </div>
            <p className="mt-2 text-[15px] leading-snug">{g.why}</p>
            <p className="mt-3 text-sm font-semibold text-muted">{off ? `Your swing: ${off} of ${ms.length} to work on` : "Your swing: all good"}</p>
            <ul className="mt-1">
              {ms.map((m) => (
                <li key={m.key} className="flex items-start gap-2.5 border-t border-line py-2.5 first:border-t-0">
                  <span aria-hidden="true" className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${BAR[band(m.score ?? 0)]}`} />
                  <span className="text-[15px] leading-snug"><b>{plainName(m.key)}.</b> {said(m, c)}</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

/** Page 3: every check, tap to open. */
export function ResultsChecks({ a }: { a: Analysis }) {
  const c = useBody(a);
  return (
    <>
      <section className="card">
        <h2 className="text-xl font-bold">All {a.metrics.length} checks</h2>
        <p className="mb-3 text-sm text-muted">Tap a check to see what your swing did and how to fix it.</p>
        <details className="group rounded-2xl bg-black/[0.04] px-4">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-90"><path d="M9 6l6 6-6 6" /></svg>
            How your score works
          </summary>
          <div className="space-y-2 pb-4 text-[15px] leading-snug">
            <p>Each check scores out of 100: 100 inside the ideal range, dropping the further outside it you are.</p>
            <p>Your score is an average where the checks that decide the shot count more:</p>
            <ul className="space-y-1 text-sm">
              <li><b>Counts most (×3):</b> moving onto your front foot, tempo.</li>
              <li><b>Counts more (×2):</b> finish balance, stance width, head movement, hips sliding sideways.</li>
              <li><b>Counts less (×1):</b> the other setup checks, front arm, swing width, and the turn angles a front-on camera can only estimate.</li>
            </ul>
            <p className="text-sm text-muted">The score rates your body movement, not where the ball went, so a good shot can still score lower if your form was off.</p>
          </div>
        </details>
        {CATS.map((cat) => {
          const ms = a.metrics.filter((m) => m.category === cat);
          if (!ms.length) return null;
          return (
            <div key={cat} className="mt-3">
              <h3 className="mb-1 text-sm font-semibold text-muted">{cat}</h3>
              <div>{ms.map((m) => <CheckRow key={m.key} m={m} c={c} />)}</div>
            </div>
          );
        })}
      </section>
      <p className="mt-3 text-sm text-muted">
        Sizes in cm are rough, worked out from your height. Turn angles and speeds are estimates from a flat phone video. They&apos;re best for tracking your own progress, not as exact lab numbers.
      </p>
    </>
  );
}
