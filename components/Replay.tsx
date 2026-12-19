"use client";
import { useEffect, useRef, useState } from "react";
import { drawArc, drawSkeleton, nearestIndex } from "@/lib/draw";
import PillTabs from "./PillTabs";
import type { Phases } from "@/lib/types";

type Props = {
  src: string;
  W: number;
  H: number;
  track: { vt: number[]; pts: number[][] };
  path: [number, number][];
  phaseTimes: Phases; // real-world seconds
  slowmo: number;
};

const KEYS: { k: keyof Phases; label: string }[] = [
  { k: "address", label: "Address" },
  { k: "top", label: "Top" },
  { k: "impact", label: "Impact" },
  { k: "finish", label: "Finish" },
];

export default function Replay({ src, W, H, track, path, phaseTimes, slowmo }: Props) {
  const vid = useRef<HTMLVideoElement>(null);
  const cvs = useRef<HTMLCanvasElement>(null);
  const [showPose, setShowPose] = useState(true);
  const [showArc, setShowArc] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(0.25);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [phase, setPhase] = useState<keyof Phases | null>(null);

  useEffect(() => {
    const v = vid.current, c = cvs.current;
    if (!v || !c) return;
    c.width = W; c.height = H;
    const ctx = c.getContext("2d")!;
    const t0 = phaseTimes.takeaway * slowmo, t1 = phaseTimes.finish * slowmo;
    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const t = v.currentTime;
      if (showArc && t >= t0) {
        const u = Math.min(1, (t - t0) / Math.max(0.001, t1 - t0));
        drawArc(ctx, path, W, H, Math.round(u * path.length));
      }
      if (showPose) {
        const i = nearestIndex(track.vt, t);
        if (i >= 0 && Math.abs(track.vt[i] - t) < 0.2) drawSkeleton(ctx, track.pts[i], W, H);
      }
      setTime(t);
      if (!v.paused) raf = requestAnimationFrame(draw);
    };
    const onMeta = () => setDur(v.duration || 0);
    const onPlay = () => { setPlaying(true); cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
    const onPause = () => { setPlaying(false); draw(); };
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("seeked", draw);
    v.addEventListener("loadeddata", draw);
    v.addEventListener("loadedmetadata", onMeta);
    onMeta();
    draw();
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("seeked", draw);
      v.removeEventListener("loadeddata", draw);
      v.removeEventListener("loadedmetadata", onMeta);
    };
  }, [W, H, track, path, phaseTimes, slowmo, showPose, showArc]);

  const jump = (k: keyof Phases) => {
    const v = vid.current;
    if (!v) return;
    v.pause();
    v.currentTime = phaseTimes[k] * slowmo;
    setPhase(k);
  };
  const toggle = () => {
    const v = vid.current;
    if (!v) return;
    if (!v.paused) { v.pause(); return; }
    v.playbackRate = rate;
    if (v.currentTime >= v.duration - 0.05) v.currentTime = 0;
    setPhase(null);
    v.play().catch(() => {});
  };
  const changeRate = (r: number) => {
    setRate(r);
    const v = vid.current;
    if (v) v.playbackRate = r;
  };
  const scrub = (t: number) => {
    const v = vid.current;
    if (!v) return;
    v.pause();
    v.currentTime = t;
    setTime(t);
    setPhase(null);
  };

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause replay" : "Play replay"}
        className="relative block w-full overflow-hidden rounded-2xl bg-black"
        style={{ aspectRatio: `${W} / ${H}`, maxHeight: "62vh" }}
      >
        <video ref={vid} src={src} playsInline muted preload="auto" className="absolute inset-0 size-full object-contain" />
        <canvas ref={cvs} aria-hidden className="absolute inset-0 size-full object-contain" />
        {!playing && (
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
            <span className="grid size-16 place-items-center rounded-full bg-black/45 ring-1 ring-white/30 backdrop-blur-sm">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="#fff"><path d="M8 5.5v13l11-6.5z" /></svg>
            </span>
          </span>
        )}
      </button>

      <div className="mt-3 flex items-center gap-3">
        <button type="button" onClick={toggle} className="press grid size-12 shrink-0 place-items-center rounded-full bg-lime text-deep" aria-label={playing ? "Pause" : "Play"}>
          {playing
            ? <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
            : <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>}
        </button>
        <input
          type="range" min={0} max={dur || 0} step={1 / 60} value={Math.min(time, dur || 0)}
          onChange={(e) => scrub(Number(e.target.value))}
          aria-label="Scrub through the swing"
          className="h-12 w-full cursor-pointer accent-[#c8f94a]"
        />
      </div>

      <div className="mt-2">
        <PillTabs label="Replay speed" fill size="sm" value={rate} onChange={changeRate}
          options={[{ value: 0.25, label: "Slow-mo" }, { value: 1, label: "Real speed" }]} />
      </div>

      <p className="mb-1.5 mt-4 text-sm font-semibold text-muted">Jump to</p>
      <PillTabs label="Jump to position" fill size="sm" value={phase} onChange={jump}
        options={KEYS.map((x) => ({ value: x.k, label: x.label }))} />

      <div className="mt-2 flex flex-wrap gap-x-5 text-sm">
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5" checked={showPose} onChange={(e) => setShowPose(e.target.checked)} /> Body lines</label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5" checked={showArc} onChange={(e) => setShowArc(e.target.checked)} /> Swing arc</label>
      </div>
    </div>
  );
}
