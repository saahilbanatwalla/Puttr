"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { listSwings, loadProfile } from "@/lib/db";
import { bodyCtx, fixFor, plainName, said } from "@/lib/plain";
import { weightOf } from "@/lib/scoring";
import type { Club, SwingRecord } from "@/lib/types";
import PillTabs from "./PillTabs";

const CLUB: Record<Club, string> = { driver: "Driver", wood: "Wood", iron: "Iron", wedge: "Wedge" };

function ago(ts: number) {
  const days = Math.floor((Date.now() - ts) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return `${Math.round(days / 30)} months ago`;
}

/** "Pick up where you left off": your latest swing and its tips, for when you haven't played in a while. */
export default function PickUp() {
  const [swings, setSwings] = useState<SwingRecord[]>([]);
  const [pick, setPick] = useState<"latest" | Club>("latest");

  useEffect(() => { listSwings().then(setSwings).catch(() => {}); }, []);
  if (!swings.length) return null;

  const clubs = (Object.keys(CLUB) as Club[]).filter((c) => swings.some((s) => s.club === c));
  const s = pick === "latest" ? swings[0] : swings.find((x) => x.club === pick) ?? swings[0];
  const fixes = s.analysis.metrics.filter((m) => m.score !== null && m.score < 85)
    .sort((a, b) => (100 - (b.score ?? 0)) * weightOf(b.key) - (100 - (a.score ?? 0)) * weightOf(a.key)).slice(0, 3);
  const body = bodyCtx(s.analysis.metrics, loadProfile().heightCm);
  const tipOf = (m: (typeof fixes)[number]) => `${said(m, body)} ${fixFor(m)}`.trim();
  const keep = s.analysis.metrics.filter((m) => (m.score ?? 0) >= 95).slice(0, 2);
  const days = Math.floor((Date.now() - s.createdAt) / 86400000);

  return (
    <section className="panel mb-4" aria-labelledby="pickup-h">
      <h2 id="pickup-h" className="text-xl font-bold">Pick up where you left off</h2>
      {days >= 14 && <p className="mt-1 text-sm text-cyan">It&apos;s been a while. Run through these before your first few swings.</p>}

      {clubs.length > 1 && (
        <PillTabs label="Show the last swing for" size="sm" className="mt-3" value={pick} onChange={setPick}
          options={[{ value: "latest" as const, label: "Latest" }, ...clubs.map((c) => ({ value: c, label: CLUB[c] }))]} />
      )}

      <div className="mt-4 flex items-center gap-4">
        {s.thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.thumb} alt={`Your ${CLUB[s.club].toLowerCase()} swing at the top`} className="h-24 w-20 shrink-0 rounded-2xl bg-black object-cover" />
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">{CLUB[s.club]}, {ago(s.createdAt)}</p>
          <p className="text-5xl font-bold leading-none tracking-tight text-lime tabular-nums" aria-label={`Score ${s.analysis.overall} out of 100`}>{s.analysis.overall}</p>
          <p className="mt-1 text-sm text-muted">Tempo {s.analysis.tempoRatio} : 1</p>
        </div>
        <Link className="btn-quiet shrink-0 self-start text-cyan" href={`/swing?id=${s.id}`} aria-label="Open this swing">
          Open
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </Link>
      </div>

      <div className="card mt-4 p-4">
        {fixes.length ? (
          <>
            <h3 className="mb-1 font-bold">Remember to work on</h3>
            <p className="text-[15px] leading-snug"><b>{plainName(fixes[0].key, fixes[0].label)}.</b> {tipOf(fixes[0])}</p>
            {fixes.length > 1 && (
              <details className="mt-2">
                <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-[#0e7c86]">Show {fixes.length - 1} more tip{fixes.length > 2 ? "s" : ""}</summary>
                <ul className="mt-1 space-y-2 text-[15px] leading-snug">
                  {fixes.slice(1).map((m) => <li key={m.key}><b>{plainName(m.key, m.label)}.</b> {tipOf(m)}</li>)}
                </ul>
              </details>
            )}
          </>
        ) : (
          <p className="text-[15px]">Nothing needed fixing on this swing. Keep the same feel.</p>
        )}
        {keep.length > 0 && <p className="mt-2 text-sm text-muted">Keep doing: {keep.map((m) => plainName(m.key, m.label).toLowerCase()).join(" and ")}.</p>}
        {fixes.length > 0 && <Link className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-[#0e7c86] underline" href="/plan">Drills for this in your plan</Link>}
      </div>
    </section>
  );
}
