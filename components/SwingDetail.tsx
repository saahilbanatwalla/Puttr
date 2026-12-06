"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { deleteSwing, getSwing } from "@/lib/db";
import type { SwingRecord } from "@/lib/types";
import Replay from "./Replay";
import Results from "./Results";

const CLUB = { driver: "Driver", wood: "Wood / hybrid", iron: "Iron", wedge: "Wedge" } as const;

export default function SwingDetail() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const [s, setS] = useState<SwingRecord | null | undefined>(undefined);
  const [url, setUrl] = useState("");
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    getSwing(id).then((r) => setS(r ?? null)).catch(() => setS(null));
  }, [id]);
  useEffect(() => {
    if (!s?.video) return;
    const u = URL.createObjectURL(s.video);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [s]);

  if (s === undefined) return <p className="text-muted">Loading…</p>;
  if (s === null)
    return (
      <section className="panel py-10 text-center">
        <h2 className="mb-2 text-xl font-bold">Swing not found</h2>
        <p className="mx-auto mb-5 max-w-sm text-muted">It may have been deleted, or saved in a different browser or on another phone.</p>
        <Link className="btn" href="/library">Back to My swings</Link>
      </section>
    );

  const remove = async () => { await deleteSwing(s.id); router.push("/library"); };
  const when = new Date(s.createdAt).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  return (
    <div>
      <Link href="/library" className="btn-quiet -ml-2 mb-1">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        My swings
      </Link>
      <h1 className="text-3xl font-bold sm:text-4xl">{CLUB[s.club]} swing</h1>
      <p className="mb-4 mt-1 text-muted">{when}</p>
      {s.note && <p className="mb-4 text-[15px]">“{s.note}”</p>}

      <Results a={s.analysis} />

      <section className="panel my-4">
        <h2 className="mb-3 text-lg font-bold">Replay</h2>
        {url ? (
          <Replay src={url} W={s.videoW} H={s.videoH} track={s.track} path={s.analysis.handPath} phaseTimes={s.analysis.phaseTimes} slowmo={s.slowmo} />
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {s.thumb && <img src={s.thumb} alt="Your swing at the top of the backswing" className="mx-auto max-h-[56vh] rounded-2xl" />}
            <p className="mt-3 text-center text-sm text-muted">The video wasn&apos;t kept for this swing. This frame shows the top of your backswing.</p>
          </>
        )}
      </section>

      <div className="grid gap-3">
        <Link className="btn w-full" href="/plan">See drills in your practice plan</Link>
        {confirm ? (
          <div className="card grid gap-3">
            <p className="font-semibold">Delete this swing for good? This can&apos;t be undone.</p>
            <div className="grid grid-cols-2 gap-3">
              <button className="btn !bg-[#c2410c] !text-white" onClick={remove}>Delete</button>
              <button className="btn-alt" onClick={() => setConfirm(false)}>Keep it</button>
            </div>
          </div>
        ) : (
          <button className="btn-alt w-full" onClick={() => setConfirm(true)}>Delete swing</button>
        )}
      </div>
    </div>
  );
}
