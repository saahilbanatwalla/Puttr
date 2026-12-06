"use client";
import { useEffect, useRef, useState } from "react";
import { drawArc, drawSkeleton, nearestIndex } from "@/lib/draw";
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
      if (!v.paused) raf = requestAnimationFrame(draw);
    };
    const onPlay = () => { setPlaying(true); cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
    const onPause = () => { setPlaying(false); draw(); };
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("seeked", draw);
    v.addEventListener("loadeddata", draw);
    draw();
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("seeked", draw);
      v.removeEventListener("loadeddata", draw);
    };
  }, [W, H, track, path, phaseTimes, slowmo, showPose, showArc]);

  const jump = (k: keyof Phases) => {
    const v = vid.current;
    if (!v) return;
    v.pause();
    v.currentTime = phaseTimes[k] * slowmo;
  };
  const play = (rate: number) => {
    const v = vid.current;
    if (!v) return;
    if (!v.paused) { v.pause(); return; }
    v.playbackRate = rate;
    if (v.currentTime >= v.duration - 0.05) v.currentTime = 0;
    v.play().catch(() => {});
  };

  return (
    <div>
      <div className="relative mx-auto w-full overflow-hidden rounded-2xl bg-black" style={{ aspectRatio: `${W} / ${H}`, maxWidth: `calc(70vh * ${W / H})` }}>
        <video ref={vid} src={src} playsInline muted preload="auto" className="absolute inset-0 size-full object-contain" />
        <canvas ref={cvs} aria-hidden className="absolute inset-0 size-full object-contain" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button className="btn" onClick={() => play(0.25)}>{playing ? "Pause" : "Play slow-mo"}</button>
        <button className="btn-alt" onClick={() => play(1)}>Real speed</button>
      </div>
      <p className="mt-4 text-sm font-semibold text-muted">Jump to</p>
      <div className="mt-1.5 overflow-x-auto">
        <div className="seg" role="group" aria-label="Jump to position">
          {KEYS.map((x) => <button key={x.k} aria-pressed="false" onClick={() => jump(x.k)}>{x.label}</button>)}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 text-sm">
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5" checked={showPose} onChange={(e) => setShowPose(e.target.checked)} /> Body lines</label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-5" checked={showArc} onChange={(e) => setShowArc(e.target.checked)} /> Swing arc</label>
      </div>
    </div>
  );
}
