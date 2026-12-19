"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { listSwings } from "@/lib/db";
import { buildPlan, loadProgress, saveProgress, type ClubFilter, type Drill } from "@/lib/plan";
import type { SwingRecord } from "@/lib/types";
import PillTabs from "./PillTabs";
import { SkeletonPage } from "./Skeleton";

const CLUBS: { v: ClubFilter; label: string }[] = [
  { v: "all", label: "All clubs" }, { v: "driver", label: "Driver" }, { v: "wood", label: "Wood" },
  { v: "iron", label: "Iron" }, { v: "wedge", label: "Wedge" },
];

function DrillCard({ d, done, onToggle }: { d: Drill; done: boolean; onToggle: () => void }) {
  return (
    <div className={`relative rounded-2xl bg-surface transition-opacity ${done ? "opacity-60" : ""}`}>
      <details className="group">
        <summary className="flex min-h-16 cursor-pointer list-none items-center gap-2 py-3 pl-4 pr-24 [&::-webkit-details-marker]:hidden">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-90"><path d="M9 6l6 6-6 6" /></svg>
          <span>
            <span className="block font-bold leading-snug">{d.name}</span>
            <span className="block text-sm text-muted">{d.reps}</span>
          </span>
        </summary>
        <div className="px-4 pb-4 pl-10">
          <p className="text-[15px] leading-snug">{d.how}</p>
          <p className="mt-2 text-sm"><span className="text-muted">Swing thought:</span> <b>“{d.cue}”</b></p>
          <a className="mt-2 inline-block text-xs text-muted underline" href={d.source.url} target="_blank" rel="noreferrer">From {d.source.label}</a>
        </div>
      </details>
      <label className="absolute right-3 top-2.5 flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
        <input type="checkbox" className="size-6" checked={done} onChange={onToggle} />
        Done
      </label>
    </div>
  );
}

export default function PlanView() {
  const [swings, setSwings] = useState<SwingRecord[] | null>(null);
  const [club, setClub] = useState<ClubFilter>("all");
  const [done, setDone] = useState<Record<string, boolean>>({});

  useEffect(() => {
    listSwings().then((s) => { setSwings(s); if (s[0]) setClub(s[0].club); }).catch(() => setSwings([]));
  }, []);

  const plan = useMemo(() => (swings ? buildPlan(swings, club) : null), [swings, club]);
  useEffect(() => { if (plan) setDone(loadProgress(plan)); }, [plan]);

  const toggle = (name: string) => {
    if (!plan) return;
    const next = { ...done, [name]: !done[name] };
    setDone(next);
    saveProgress(plan, next);
  };

  if (!swings) return <SkeletonPage />;
  if (!swings.length)
    return (
      <div>
        <h1 className="mb-4 text-3xl font-bold">Practice plan</h1>
        <section className="panel py-10 text-center">
          <h2 className="mb-2 text-xl font-bold">Your plan builds itself from your swings</h2>
          <p className="mx-auto mb-5 max-w-sm text-muted">Save a few swings and Puttr picks the drills that will help you most, club by club.</p>
          <Link className="btn" href="/">Analyse a swing</Link>
        </section>
      </div>
    );

  const count = (c: ClubFilter) => swings.filter((s) => c === "all" || s.club === c).length;
  const clubName = club === "all" ? "" : `${club} `;

  return (
    <div>
      <h1 className="mb-1 text-3xl font-bold">Practice plan</h1>
      <p className="mb-4 text-muted">No schedule. Tap a drill to see how, mark it done, then record a few swings to see if it&apos;s working.</p>

      <PillTabs label="Plan for club" className="mb-4" value={club} onChange={setClub}
        options={CLUBS.filter((c) => count(c.v) > 0).map((c) => ({ value: c.v, label: <>{c.label} <span className="font-normal opacity-75">{count(c.v)}</span></> }))} />

      {plan && (
        <>
          <section className="panel mb-4">
            <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
              <div>
                <span className="score-xl">{plan.overallAvg}</span>
                <p className="mt-1 text-sm text-muted">Average of your last {plan.basedOn} {clubName}swing{plan.basedOn === 1 ? "" : "s"}</p>
              </div>
              <div className="min-w-[200px] flex-1 space-y-1 text-[15px]">
                {plan.trend !== null && <p><b className="text-cyan">{plan.trend >= 0 ? "Up" : "Down"} {Math.abs(plan.trend)} points</b> compared with your earlier swings.</p>}
                {plan.tempoSpread !== null && <p className="text-muted">Tempo varies by ±{plan.tempoSpread}{plan.tempoSpread > 0.4 ? ". Steadier tempo will help." : ", nice and consistent."}</p>}
                {plan.strengths.length > 0 && <p className="text-muted">Strengths: {plan.strengths.join(", ").toLowerCase()}.</p>}
                {plan.basedOn < 3 && <p className="text-muted">Save a few more swings with this club for a more reliable plan.</p>}
              </div>
            </div>
          </section>

          {plan.focus.length === 0 ? (
            <section className="card">
              <h2 className="text-xl font-bold">Keep it sharp</h2>
              <p className="mb-3 mt-1 text-muted">Everything scores 85 or more with this club. These keep your rhythm and balance dialled in.</p>
              <div className="grid gap-3">{plan.maintenance.map((d) => <DrillCard key={d.name} d={d} done={!!done[d.name]} onToggle={() => toggle(d.name)} />)}</div>
            </section>
          ) : (
            <div className="grid gap-4">
              {plan.focus.map((f, i) => (
                <section key={f.key} className="card">
                  <p className="text-sm font-semibold text-muted">Priority {i + 1}</p>
                  <h2 className="text-xl font-bold">{f.label}</h2>
                  {f.fix && <p className="mt-1 text-[15px] leading-snug">{f.fix}</p>}
                  <p className="mb-3 mt-1 text-sm text-muted">
                    Ideal: {f.idealText}. Average score {f.avgScore}.
                  </p>
                  <div className="grid gap-3">
                    {f.drills.map((d) => <DrillCard key={d.name} d={d} done={!!done[d.name]} onToggle={() => toggle(d.name)} />)}
                  </div>
                </section>
              ))}
            </div>
          )}
          <p className="mt-4 text-sm text-muted">Ticks clear themselves when your focus areas change.</p>
        </>
      )}
    </div>
  );
}
