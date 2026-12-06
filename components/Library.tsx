"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { listSwings } from "@/lib/db";
import type { SwingRecord } from "@/lib/types";
import ProgressChart from "./ProgressChart";
import { BAND_WORD, band } from "./Results";

const CLUB = { driver: "Driver", wood: "Wood", iron: "Iron", wedge: "Wedge" } as const;

export default function Library() {
  const [swings, setSwings] = useState<SwingRecord[] | null>(null);
  const [club, setClub] = useState<"all" | keyof typeof CLUB>("all");
  const [chart, setChart] = useState<"overall" | "tempo">("overall");
  const [err, setErr] = useState("");

  useEffect(() => {
    listSwings().then(setSwings).catch(() => { setErr("Puttr couldn't open your saved swings in this browser."); setSwings([]); });
  }, []);

  if (!swings) return <p className="text-muted">Loading your swings…</p>;
  const shown = club === "all" ? swings : swings.filter((s) => s.club === club);
  const clubs = (["driver", "wood", "iron", "wedge"] as const).filter((c) => swings.some((s) => s.club === c));

  return (
    <div>
      <h1 className="mb-1 text-3xl font-bold sm:text-4xl">My swings</h1>
      <p className="mb-4 text-muted">{swings.length} saved on this phone.</p>
      {err && <p role="alert" className="mb-4 rounded-2xl bg-amber px-4 py-3 font-semibold text-deep">{err}</p>}

      {swings.length === 0 ? (
        <section className="panel py-10 text-center">
          <h2 className="mb-2 text-xl font-bold">No swings yet</h2>
          <p className="mx-auto mb-5 max-w-sm text-muted">Record or upload your first swing and save it. Your progress shows up here.</p>
          <Link className="btn" href="/">Analyse a swing</Link>
        </section>
      ) : (
        <>
          {clubs.length > 1 && (
            <div className="mb-4 overflow-x-auto">
              <div className="seg" role="group" aria-label="Filter by club">
                <button aria-pressed={club === "all"} onClick={() => setClub("all")}>All</button>
                {clubs.map((c) => <button key={c} aria-pressed={club === c} onClick={() => setClub(c)}>{CLUB[c]}</button>)}
              </div>
            </div>
          )}

          {shown.length >= 2 && (
            <section className="panel mb-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Progress</h2>
                <div className="seg" role="group" aria-label="Chart">
                  <button aria-pressed={chart === "overall"} onClick={() => setChart("overall")}>Score</button>
                  <button aria-pressed={chart === "tempo"} onClick={() => setChart("tempo")}>Tempo</button>
                </div>
              </div>
              <ProgressChart swings={shown} metric={chart} />
              {chart === "tempo" && <p className="mt-2 text-sm text-muted">Aim for a steady line near the dashed 3 : 1 mark.</p>}
            </section>
          )}

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {shown.map((s) => {
              const b = band(s.analysis.overall);
              return (
                <li key={s.id}>
                  <Link href={`/swing?id=${s.id}`} className="block overflow-hidden rounded-3xl bg-white/[0.07] ring-1 ring-white/10 hover:ring-lime/60">
                    {s.thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.thumb} alt="" className="block aspect-[4/5] w-full bg-black object-cover" />
                    ) : <div className="aspect-[4/5] bg-black/40" />}
                    <div className="flex items-end justify-between gap-2 p-3">
                      <div className="min-w-0">
                        <p className="font-bold">{CLUB[s.club]}</p>
                        <p className="text-sm text-muted">{new Date(s.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-bold leading-none text-lime tabular-nums">{s.analysis.overall}</p>
                        <p className="text-[11px] text-muted">{BAND_WORD[b]}</p>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          {shown.length === 0 && <p className="text-muted">No swings with this club yet.</p>}
        </>
      )}
    </div>
  );
}
