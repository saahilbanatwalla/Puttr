"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/*
  Segmented control with a "tap pill glide": the lime pill slides to the option you tap.
  - kind "toggle": a group of pressed buttons (aria-pressed), for choices like club or handedness.
  - kind "tabs": a tab list (aria-selected), for switching views such as the Lies cards.
  - fill: options share the full width equally; otherwise the row scrolls sideways and the
    chosen option is smoothly scrolled into view, so the glide is always visible.
  Motion turns off with the phone's "Reduce motion" setting (see globals.css).
*/
export type PillOption<T extends string | number> = { value: T; label: ReactNode; aria?: string };

type Props<T extends string | number> = {
  options: PillOption<T>[];
  value: T | null;
  onChange: (v: T) => void;
  label: string;
  kind?: "toggle" | "tabs";
  fill?: boolean;
  size?: "md" | "sm";
  className?: string;
  idPrefix?: string;
};

export default function PillTabs<T extends string | number>({
  options, value, onChange, label, kind = "toggle", fill = false, size = "md", className = "", idPrefix,
}: Props<T>) {
  const scroller = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  const [animate, setAnimate] = useState(false);
  const index = options.findIndex((o) => o.value === value);

  // Measure the chosen button and move the pill there.
  useLayoutEffect(() => {
    const measure = () => {
      const b = btns.current[index];
      if (!b) { setPill(null); return; }
      setPill({ x: b.offsetLeft, w: b.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (row.current) ro.observe(row.current);
    return () => ro.disconnect();
  }, [index, options.length]);

  // Only animate after the first placement, so the pill doesn't fly in on page load.
  useLayoutEffect(() => {
    if (pill && !animate) {
      const id = requestAnimationFrame(() => setAnimate(true));
      return () => cancelAnimationFrame(id);
    }
  }, [pill, animate]);

  // Keep the chosen option on screen when the row scrolls sideways.
  useLayoutEffect(() => {
    const s = scroller.current, b = btns.current[index];
    if (fill || !s || !b || s.scrollWidth <= s.clientWidth) return;
    const left = b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2;
    s.scrollTo({ left: Math.max(0, left), behavior: animate ? "smooth" : "auto" });
  }, [index, fill, animate]);

  const pad = size === "sm" ? "min-h-9 px-3 text-sm" : "min-h-10 px-3.5";
  const isTabs = kind === "tabs";

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (!isTabs) return;
    const n = options.length;
    const next = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : -1;
    if (next < 0) return;
    e.preventDefault();
    onChange(options[next].value);
    btns.current[next]?.focus();
  };

  return (
    <div ref={scroller} className={`no-scrollbar max-w-full ${fill ? "" : "overflow-x-auto"} ${className}`}>
      <div
        ref={row}
        role={isTabs ? "tablist" : "group"}
        aria-label={label}
        className={`relative rounded-2xl bg-surface p-1 ${fill ? "grid w-full" : "inline-flex gap-1"}`}
        style={fill ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
      >
        {pill && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-1 top-1 left-0 rounded-xl bg-lime shadow-[0_2px_10px_rgba(200,249,74,0.35)] ${animate ? "pill-glide" : ""}`}
            style={{ transform: `translateX(${pill.x}px)`, width: pill.w }}
          />
        )}
        {options.map((o, i) => {
          const on = i === index;
          return (
            <button
              key={String(o.value)}
              ref={(el) => { btns.current[i] = el; }}
              type="button"
              id={idPrefix ? `${idPrefix}-tab-${o.value}` : undefined}
              role={isTabs ? "tab" : undefined}
              aria-selected={isTabs ? on : undefined}
              aria-controls={isTabs && idPrefix ? `${idPrefix}-panel-${o.value}` : undefined}
              aria-pressed={isTabs ? undefined : on}
              aria-label={o.aria}
              tabIndex={isTabs ? (on || (index < 0 && i === 0) ? 0 : -1) : undefined}
              onClick={() => onChange(o.value)}
              onKeyDown={(e) => onKey(e, i)}
              className={`press relative z-10 cursor-pointer whitespace-nowrap rounded-xl font-semibold transition-colors duration-200 ${pad} ${fill ? "!px-1" : ""} ${on ? "text-deep" : "text-muted"}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
