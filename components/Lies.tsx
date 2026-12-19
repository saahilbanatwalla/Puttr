"use client";
import { useEffect, useState } from "react";
import { loadProfile } from "@/lib/db";
import { LIES, type Lie } from "@/lib/lies";
import LieArt from "./LieArt";
import Pager from "./Pager";

function LieCard({ lie }: { lie: Lie }) {
  return (
    <section className="card">
      <div className="-mx-1 -mt-1 mb-4 overflow-hidden rounded-2xl"><LieArt id={lie.id} /></div>
      <h2 className="text-2xl font-bold">{lie.name}</h2>
      <p className="mb-5 mt-1 text-[17px] leading-snug">{lie.summary}</p>
      <h3 className="mb-2 font-bold">Setup</h3>
      <ul className="mb-5 list-disc space-y-2 pl-5 text-[15px] leading-snug marker:text-[#5fb83a]">{lie.setup.map((t) => <li key={t}>{t}</li>)}</ul>
      <h3 className="mb-2 font-bold">Swing</h3>
      <ul className="list-disc space-y-2 pl-5 text-[15px] leading-snug marker:text-[#5fb83a]">{lie.swing.map((t) => <li key={t}>{t}</li>)}</ul>
      <p className="mt-5 rounded-2xl bg-surface px-4 py-3"><b>What to expect:</b> {lie.expect}</p>
      <p className="mt-4 text-xs text-muted">
        Based on{" "}
        {lie.sources.map((s, i) => (
          <span key={s.url}>{i > 0 && (i === lie.sources.length - 1 ? " and " : ", ")}<a className="underline" href={s.url} target="_blank" rel="noreferrer">{s.label}</a></span>
        ))}
      </p>
    </section>
  );
}

export default function Lies() {
  const [lefty, setLefty] = useState(false);
  useEffect(() => { setLefty(loadProfile().hand === "left"); }, []);

  return (
    <div>
      <h1 className="mb-1 text-3xl font-bold">Playing from different lies</h1>
      <p className="mb-4 text-muted">A quick check before the shot. Swipe or tap to switch lies.</p>
      {lefty && <p className="mb-4 rounded-2xl bg-surface px-4 py-3 text-sm font-semibold">You&apos;re set as left-handed: swap &quot;left&quot; and &quot;right&quot; in these tips.</p>}
      <Pager id="lie" label="Lie" tabSize="sm" pages={LIES.map((l) => ({ id: l.id, tab: l.short, content: <LieCard lie={l} /> }))} />
    </div>
  );
}
