"use client";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import PillTabs from "./PillTabs";

/*
  Swipeable pages with gliding pill tabs on top. Swipe left/right or tap a tab: both stay in sync.
  Uses native scroll-snap, so swiping feels like the phone's own. The height follows the page you're on,
  so a short page doesn't leave a big gap under it.
*/
export type Page = { id: string; tab: ReactNode; content: ReactNode };

export default function Pager({ pages, label, id, fillTabs = true, tabSize = "md", initial = 0, onPage }: {
  pages: Page[]; label: string; id: string; fillTabs?: boolean; tabSize?: "md" | "sm"; initial?: number; onPage?: (i: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const slides = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(initial);
  const [height, setHeight] = useState<number | undefined>(undefined);
  const programmatic = useRef(false);

  // Follow the active page's height.
  useLayoutEffect(() => {
    const el = slides.current[active];
    if (!el) return;
    const set = () => setHeight(el.offsetHeight);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, [active, pages.length]);

  // Swiping: work out which page is centred.
  useEffect(() => {
    const t = track.current;
    if (!t) return;
    let timer = 0;
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth));
        programmatic.current = false;
        setActive((a) => (a === i ? a : i));
      }, 60);
    };
    t.addEventListener("scroll", onScroll, { passive: true });
    return () => { t.removeEventListener("scroll", onScroll); window.clearTimeout(timer); };
  }, []);

  useEffect(() => { onPage?.(active); }, [active, onPage]);

  const go = (i: number) => {
    const t = track.current;
    setActive(i);
    if (!t) return;
    programmatic.current = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    t.scrollTo({ left: i * t.clientWidth, behavior: reduce ? "auto" : "smooth" });
  };

  // Start on the initial page without animating.
  useLayoutEffect(() => {
    const t = track.current;
    if (t && initial) t.scrollLeft = initial * t.clientWidth;
  }, [initial]);

  return (
    <div>
      <PillTabs
        kind="tabs" label={label} idPrefix={id} fill={fillTabs} size={tabSize}
        options={pages.map((p, i) => ({ value: i, label: p.tab }))}
        value={active} onChange={go} className="mb-4"
      />
      <div
        ref={track}
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory items-start overflow-x-auto overscroll-x-contain transition-[height] duration-300"
        style={{ height }}
      >
        {pages.map((p, i) => (
          <div
            key={p.id}
            ref={(el) => { slides.current[i] = el; }}
            id={`${id}-panel-${i}`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${i}`}
            aria-hidden={i !== active}
            inert={i !== active ? true : undefined}
            className="w-full shrink-0 snap-center snap-always px-4"
          >
            {p.content}
          </div>
        ))}
      </div>
    </div>
  );
}
