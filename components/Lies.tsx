"use client";
import { useEffect, useState } from "react";
import { loadProfile } from "@/lib/db";
import { LIES } from "@/lib/lies";

export default function Lies() {
  const [open, setOpen] = useState(LIES[0].id);
  const [lefty, setLefty] = useState(false);
  useEffect(() => { setLefty(loadProfile().hand === "left"); }, []);
  const lie = LIES.find((l) => l.id === open) ?? LIES[0];

  return (
    <div>
      <h1 className="mb-1 text-3xl font-bold sm:text-4xl">Playing from different lies</h1>
      <p className="mb-4 text-muted">A quick check before the shot. Tap a lie to see how to set up and what to expect.</p>
      {lefty && <p className="mb-4 rounded-2xl bg-surface px-4 py-3 text-sm font-semibold">You're set as left-handed: swap &quot;left&quot; and &quot;right&quot; in these tips.</p>}

      <div className="mb-4 overflow-x-auto">
        <div className="seg" role="tablist" aria-label="Lie">
          {LIES.map((l) => (
            <button key={l.id} role="tab" aria-selected={open === l.id} aria-pressed={open === l.id} onClick={() => setOpen(l.id)} className="whitespace-nowrap">
              {l.name}
            </button>
          ))}
        </div>
      </div>

      <section className="card" role="tabpanel">
        <h2 className="text-2xl font-bold">{lie.name}</h2>
        <p className="mb-5 mt-1 text-[17px] leading-snug">{lie.summary}</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="mb-2 font-bold">Setup</h3>
            <ul className="list-disc space-y-2 pl-5 text-[15px] leading-snug marker:text-[#5fb83a]">{lie.setup.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
          <div>
            <h3 className="mb-2 font-bold">Swing</h3>
            <ul className="list-disc space-y-2 pl-5 text-[15px] leading-snug marker:text-[#5fb83a]">{lie.swing.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        </div>
        <p className="mt-5 rounded-2xl bg-surface px-4 py-3"><b>What to expect:</b> {lie.expect}</p>
        <p className="mt-4 text-xs text-muted">
          Based on{" "}
          {lie.sources.map((s, i) => (
            <span key={s.url}>{i > 0 && (i === lie.sources.length - 1 ? " and " : ", ")}<a className="underline" href={s.url} target="_blank" rel="noreferrer">{s.label}</a></span>
          ))}
        </p>
      </section>
    </div>
  );
}
