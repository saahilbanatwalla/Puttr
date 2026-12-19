"use client";
import { useRef, useState, type ReactNode } from "react";
import PillTabs from "./PillTabs";

/*
  Tabbed pages: tap a pill to switch. The tabs stay pinned at the top while you scroll,
  the new page fades in, and switching takes you to the top of that page.
  Hidden pages stay mounted (so a replay keeps its place) but any video in them is paused.
*/
export type Page = { id: string; tab: ReactNode; content: ReactNode };

export default function Pager({ pages, label, id, fillTabs = true, tabSize = "md", initial = 0, onPage }: {
  pages: Page[]; label: string; id: string; fillTabs?: boolean; tabSize?: "md" | "sm"; initial?: number; onPage?: (i: number) => void;
}) {
  const [active, setActive] = useState(initial);
  const root = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLDivElement | null)[]>([]);

  const go = (i: number) => {
    if (i === active) return;
    // Stop anything playing on the page we're leaving.
    panels.current[active]?.querySelectorAll("video").forEach((v) => v.pause());
    setActive(i);
    onPage?.(i);
    // If you'd scrolled down past the tabs, start the new page at its top.
    const el = root.current;
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 8;
      if (window.scrollY > top) window.scrollTo({ top, behavior: "auto" });
    }
  };

  return (
    <div ref={root}>
      <div className="sticky top-0 z-10 -mx-4 mb-4 px-4 pb-2 pt-[calc(env(safe-area-inset-top)+8px)] [background:linear-gradient(to_bottom,var(--deep-ink)_70%,transparent)]">
        <PillTabs
          kind="tabs" label={label} idPrefix={id} fill={fillTabs} size={tabSize}
          options={pages.map((p, i) => ({ value: i, label: p.tab }))}
          value={active} onChange={go}
        />
      </div>
      {pages.map((p, i) => (
        <div
          key={p.id}
          ref={(el) => { panels.current[i] = el; }}
          id={`${id}-panel-${i}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${i}`}
          hidden={i !== active}
          className={i === active ? "page-fade" : undefined}
        >
          {p.content}
        </div>
      ))}
    </div>
  );
}
