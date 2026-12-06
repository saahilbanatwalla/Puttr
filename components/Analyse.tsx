"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { listSwings, loadProfile, requestPersistence, saveProfile, saveSwing } from "@/lib/db";
import { drawArc, drawSkeleton, nearestIndex } from "@/lib/draw";
import { analyseFrames, SwingError } from "@/lib/metrics";
import { loadLandmarker, runPose, type PoseRun } from "@/lib/pose";
import type { Analysis, Club, Hand, Profile } from "@/lib/types";
import CameraGuide, { ballLabel } from "./CameraGuide";
import PickUp from "./PickUp";
import Replay from "./Replay";
import Results from "./Results";

type Stage = "setup" | "camera" | "countdown" | "recording" | "clip" | "analysing" | "done";

const CLUBS: { v: Club; label: string; short: string }[] = [
  { v: "driver", label: "Driver", short: "Driver" }, { v: "wood", label: "Wood", short: "Wood" },
  { v: "iron", label: "Iron", short: "Iron" }, { v: "wedge", label: "Wedge", short: "Wedge" },
];
const SLOWMO = [
  { v: 1, label: "Normal speed" },
  { v: 4, label: "Slow-mo 120 fps (4×)" },
  { v: 8, label: "Slow-mo 240 fps (8×)" },
];

function pickMime() {
  const opts = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
  return opts.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m)) ?? "";
}

const BAD_VIDEO = "Puttr couldn't read this video. Choose a video file (MP4 or MOV works best), or record the swing again.";

/** Resolves once the video's length and size are known; rejects for unreadable or non-video files. */
function videoReady(v: HTMLVideoElement, ms = 8000) {
  return new Promise<void>((resolve, reject) => {
    if (v.error) return reject(new Error(BAD_VIDEO));
    if (v.readyState >= 1 && v.videoWidth > 0) return resolve();
    const done = (fn: () => void) => { clearTimeout(t); v.removeEventListener("loadedmetadata", ok); v.removeEventListener("error", bad); fn(); };
    const ok = () => done(() => (v.videoWidth > 0 ? resolve() : reject(new Error(BAD_VIDEO))));
    const bad = () => done(() => reject(new Error(BAD_VIDEO)));
    const t = setTimeout(bad, ms);
    v.addEventListener("loadedmetadata", ok);
    v.addEventListener("error", bad);
  });
}

export default function Analyse() {
  const [profile, setProfile] = useState<Profile>({ hand: "right", heightCm: 175 });
  const [club, setClub] = useState<Club>("iron");
  const [slowmo, setSlowmo] = useState(1);
  const [recSecs, setRecSecs] = useState(6);
  const [stage, setStage] = useState<Stage>("setup");
  const [count, setCount] = useState(0);
  const [clip, setClip] = useState<{ blob: Blob; url: string } | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ a: Analysis; run: PoseRun; W: number; H: number } | null>(null);
  const [note, setNote] = useState("");
  const [keepVideo, setKeepVideo] = useState(true);
  const [savedId, setSavedId] = useState<string | null>(null);

  const live = useRef<HTMLVideoElement>(null);
  const work = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const fileIn = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);

  const [hasSwings, setHasSwings] = useState(false);
  const [camAspect, setCamAspect] = useState(9 / 16);
  const [showGuide, setShowGuide] = useState(true);
  const [heightText, setHeightText] = useState("175");
  useEffect(() => { const p = loadProfile(); setProfile(p); setHeightText(String(p.heightCm)); }, []);
  useEffect(() => { if (stage === "setup") listSwings().then((x) => setHasSwings(x.length > 0)).catch(() => {}); }, [stage]);
  useEffect(() => () => { stream.current?.getTracks().forEach((t) => t.stop()); }, []);
  // Connect the camera to the preview once React has drawn the <video> for the camera stage.
  const showingCamera = stage === "camera" || stage === "countdown" || stage === "recording";
  useEffect(() => {
    const v = live.current, s = stream.current;
    if (!showingCamera || !v || !s) return;
    if (v.srcObject !== s) v.srcObject = s;
    v.play().catch(() => {});
  }, [showingCamera, stage]);
  // Start downloading the pose model early so analysis starts faster.
  useEffect(() => { loadLandmarker().catch(() => {}); }, []);

  const updateProfile = (p: Partial<Profile>) => {
    const next = { ...profile, ...p };
    setProfile(next);
    saveProfile(next);
  };

  const reset = () => {
    abort.current?.abort();
    if (clip) URL.revokeObjectURL(clip.url);
    setClip(null); setResult(null); setError(""); setSavedId(null); setNote(""); setProgress(0);
    setStage("setup");
  };

  const takeClip = (blob: Blob) => {
    if (clip) URL.revokeObjectURL(clip.url);
    setClip({ blob, url: URL.createObjectURL(blob) });
    setResult(null); setSavedId(null); setError("");
    setStage("clip");
  };

  const openCamera = async () => {
    setError("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", frameRate: { ideal: 60 }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      stream.current = s;
      setStage("camera");

    } catch {
      setError("Puttr couldn't open your camera. Allow camera access in your browser settings, or upload a video instead.");
    }
  };

  const closeCamera = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };

  const startRecording = async () => {
    const s = stream.current;
    if (!s) return;
    setStage("countdown");
    for (let i = 5; i > 0; i--) { setCount(i); await new Promise((r) => setTimeout(r, 1000)); }
    const mime = pickMime();
    const rec = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      closeCamera();
      takeClip(new Blob(chunks, { type: rec.mimeType || "video/mp4" }));
    };
    setSlowmo(1);
    setStage("recording");
    rec.start();
    setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, recSecs * 1000);
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) takeClip(f);
  };

  const analyse = async () => {
    const v = work.current;
    if (!v || !clip) return;
    setStage("analysing"); setError(""); setProgress(0);
    abort.current = new AbortController();
    try {
      setStatus("Opening your video…");
      await videoReady(v);
      setStatus("Loading the body-tracking model…");
      await loadLandmarker();
      setStatus("Reading your body positions frame by frame…");
      const run = await runPose(v, slowmo, setProgress, abort.current.signal);
      const W = v.videoWidth, H = v.videoHeight;
      const a = analyseFrames(run.frames, { hand: profile.hand, club, heightCm: profile.heightCm, width: W, height: H });
      setResult({ a, run, W, H });
      setStage("done");
      requestPersistence();
    } catch (e) {
      if ((e as Error).message === "Cancelled") return;
      setError(e instanceof SwingError ? e.message : (e as Error).message || "Something went wrong while analysing this clip.");
      setStage("clip");
    }
  };

  const makeThumb = async (): Promise<string> => {
    const v = work.current;
    if (!v || !result) return "";
    const t = result.a.phaseTimes.top * slowmo;
    await new Promise<void>((res) => { const d = () => { v.removeEventListener("seeked", d); res(); }; v.addEventListener("seeked", d); v.currentTime = t; setTimeout(d, 1500); });
    const w = 360, h = Math.round((360 * result.H) / result.W);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(v, 0, 0, w, h);
    drawArc(ctx, result.a.handPath, w, h);
    const i = nearestIndex(result.run.vt, t);
    if (i >= 0) drawSkeleton(ctx, result.run.pts[i], w, h);
    return c.toDataURL("image/jpeg", 0.75);
  };

  const save = async () => {
    if (!result || !clip) return;
    const id = (crypto.randomUUID?.() ?? String(Date.now()));
    try {
      const thumb = await makeThumb();
      await saveSwing({
        id, createdAt: Date.now(), club, hand: profile.hand, slowmo, note: note.trim(),
        analysis: result.a, thumb, video: keepVideo ? clip.blob : undefined,
        videoW: result.W, videoH: result.H, track: { vt: result.run.vt, pts: result.run.pts },
      });
      setSavedId(id);
    } catch {
      setError("Couldn't save this swing. Your phone may be low on storage, so try saving without the video.");
    }
  };

  const busy = stage === "analysing";

  const clubPicker = (
    <>
      <div className="seg !grid w-full grid-cols-4" role="group" aria-label="Club">
        {CLUBS.map((c) => (
          <button key={c.v} aria-pressed={club === c.v} onClick={() => setClub(c.v)} className="!px-1">{c.short}</button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted">Wood includes hybrids. Use full swings, not chips or putts.</p>
    </>
  );

  const details = (
    <section className="card mb-4">
      <h2 className="mb-3 text-lg font-bold">Your details</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="field">
          Handed
          <div className="seg" role="group" aria-label="Handedness">
            {(["right", "left"] as Hand[]).map((h) => (
              <button key={h} aria-pressed={profile.hand === h} onClick={() => updateProfile({ hand: h })}>
                {h === "right" ? "Right" : "Left"}
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          Your height (cm)
          <input className="input" type="number" inputMode="numeric" min={120} max={220} value={heightText}
            onChange={(e) => setHeightText(e.target.value)}
            onBlur={() => {
              const n = Math.round(Number(heightText));
              const h = Number.isFinite(n) && n > 0 ? Math.max(120, Math.min(220, n)) : profile.heightCm;
              setHeightText(String(h));
              if (h !== profile.heightCm) updateProfile({ heightCm: h });
            }} />
        </label>
        <label className="field">
          Video speed
          <select className="input" value={slowmo} onChange={(e) => setSlowmo(Number(e.target.value))}>
            {SLOWMO.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
          </select>
        </label>
      </div>
      <p className="mt-3 text-sm text-muted">
        Your height turns on-screen movement into real speeds. For a slow-motion clip from your camera app, pick its speed so tempo comes out right.
      </p>
    </section>
  );

  return (
    <div>
      {stage === "setup" && (
        <>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h1 className="text-3xl font-bold sm:text-4xl">Analyse a swing</h1>
            {hasSwings && <a href="#film" className="btn shrink-0 !min-h-11 !px-4 text-sm">New swing</a>}
          </div>
          <PickUp />
          <section id="film" className="panel mb-4 scroll-mt-4">
            <h2 className="text-xl font-bold">Film your swing</h2>
            <p className="mb-4 mt-1 text-muted">From the front, whole body in frame. Puttr checks your setup, turn, tempo and balance.</p>
            <p className="mb-2 text-sm font-semibold text-muted">Which club?</p>
            <div className="mb-5">{clubPicker}</div>
            <div className="grid gap-3 sm:grid-cols-2">
              <button className="btn w-full" onClick={openCamera}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2.5" /><path d="M16 10.5l5-3v9l-5-3" /></svg>
                Record swing
              </button>
              <button className="btn-alt w-full" onClick={() => fileIn.current?.click()}>Upload a video</button>
              <input ref={fileIn} type="file" accept="video/*" onChange={onFile} />
            </div>
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer font-semibold text-cyan">How to film for the best results</summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
                <li>Prop your phone at hip height, 3–4 m in front of you, facing your chest.</li>
                <li>Fit your whole body in, with room above your head for your hands.</li>
                <li>Start still at address and keep filming until you hold your finish.</li>
                <li>Good light helps. Slow-mo from your camera app is the most accurate.</li>
              </ol>
            </details>
          </section>
          {details}
        </>
      )}

      {(stage === "camera" || stage === "countdown" || stage === "recording") && (
        <section className="panel mb-4">
          <div className="relative mx-auto overflow-hidden rounded-2xl bg-black"
            style={{ aspectRatio: `${camAspect}`, width: `min(100%, calc(64vh * ${camAspect}))` }}>
            <video ref={live} playsInline muted autoPlay className="absolute inset-0 size-full object-cover"
              onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth && v.videoHeight) setCamAspect(v.videoWidth / v.videoHeight); }} />
            {showGuide && <CameraGuide aspect={camAspect} club={club} hand={profile.hand} />}
            {stage === "countdown" && <div className="absolute inset-0 grid place-items-center text-8xl font-bold text-lime drop-shadow-lg" aria-live="assertive">{count}</div>}
            {stage === "recording" && <span className="absolute left-3 top-3 rounded-full bg-amber px-3 py-1 text-sm font-bold text-deep" aria-live="polite">Recording</span>}
          </div>
          <div className="mt-3 flex items-start justify-between gap-3">
            <p className="text-sm text-muted">
              Stand inside the outline with your feet on the line. <span className="font-semibold text-lime">{ballLabel(club)}.</span>
            </p>
            <button className="btn-quiet shrink-0 !min-h-10 text-sm text-cyan" onClick={() => setShowGuide((g) => !g)} aria-pressed={showGuide}>
              {showGuide ? "Hide guide" : "Show guide"}
            </button>
          </div>
          {stage === "camera" ? (
            <div className="mt-4 grid gap-3">
              <div>{clubPicker}</div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-semibold text-muted">Record for</span>
                <div className="seg" role="group" aria-label="Recording length">
                  {[4, 6, 8, 10].map((n) => <button key={n} aria-pressed={recSecs === n} onClick={() => setRecSecs(n)}>{n} s</button>)}
                </div>
              </div>
              <button className="btn w-full" onClick={startRecording}>Start recording</button>
              <button className="btn-alt w-full" onClick={() => { closeCamera(); setStage("setup"); }}>Cancel</button>
              <p className="text-center text-sm text-muted">You get a 5-second countdown to walk to the ball.</p>
            </div>
          ) : (
            <p className="mt-4 text-center text-muted">Get into your address position and swing when ready.</p>
          )}
        </section>
      )}

      {clip && (stage === "clip" || stage === "analysing") && (
        <>
          <h1 className="mb-4 text-3xl font-bold sm:text-4xl">Check your clip</h1>
          <section className="panel mb-4">
            <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-2xl bg-black">
              <video ref={work} src={clip.url} playsInline muted controls={!busy} preload="auto" className="max-h-[56vh] w-full" />
            </div>
            {busy ? (
              <div className="mt-4" aria-live="polite">
                <p className="mb-2 text-sm font-semibold">{status} {Math.round(progress * 100)}%</p>
                <div className="h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full bg-lime transition-[width]" style={{ width: `${progress * 100}%` }} /></div>
                <button className="btn-alt mt-4 w-full" onClick={() => { abort.current?.abort(); setStage("clip"); }}>Cancel</button>
              </div>
            ) : (
              <div className="mt-4 grid gap-3">
                <p className="text-sm font-semibold text-muted">Club in this clip</p>
                <div>{clubPicker}</div>
                <button className="btn mt-1 w-full" onClick={analyse}>Analyse swing</button>
                <button className="btn-alt w-full" onClick={reset}>Choose another clip</button>
              </div>
            )}
          </section>
          {!busy && details}
        </>
      )}

      {/* Keep the working video mounted (hidden) after analysis for the thumbnail */}
      {clip && stage === "done" && <video ref={work} src={clip.url} playsInline muted preload="auto" className="hidden" />}

      {error && <p role="alert" className="mb-4 rounded-2xl bg-amber px-4 py-3 font-semibold text-deep">{error}</p>}

      {stage === "done" && result && clip && (
        <>
          <h1 className="mb-4 text-3xl font-bold sm:text-4xl">Your {CLUBS.find((c) => c.v === club)?.label.toLowerCase()} swing</h1>
          <Results a={result.a} />
          <section className="panel my-4">
            <h2 className="mb-3 text-lg font-bold">Replay</h2>
            <Replay src={clip.url} W={result.W} H={result.H} track={result.run} path={result.a.handPath} phaseTimes={result.a.phaseTimes} slowmo={slowmo} />
          </section>
          <section className="card">
            {savedId ? (
              <div className="grid gap-3">
                <p className="font-bold text-good">Saved to My swings.</p>
                <button className="btn w-full" onClick={reset}>Analyse another swing</button>
                <div className="grid grid-cols-2 gap-3">
                  <Link className="btn-alt" href={`/swing?id=${savedId}`}>Open swing</Link>
                  <Link className="btn-alt" href="/plan">Practice plan</Link>
                </div>
              </div>
            ) : (
              <div className="grid gap-3">
                <h2 className="text-lg font-bold">Save this swing</h2>
                <label className="field">
                  Note (optional)
                  <input className="input" type="text" maxLength={120} placeholder="For example: range session, felt quick" value={note} onChange={(e) => setNote(e.target.value)} />
                </label>
                <label className="flex min-h-11 items-center gap-2.5 text-sm"><input type="checkbox" className="size-5" checked={keepVideo} onChange={(e) => setKeepVideo(e.target.checked)} /> Keep the video on this phone (uses storage)</label>
                <button className="btn w-full" onClick={save}>Save to My swings</button>
                <button className="btn-alt w-full" onClick={reset}>Discard</button>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
