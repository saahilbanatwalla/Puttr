"use client";
// Runs Google's MediaPipe Pose Landmarker in the browser, frame by frame over a video.
import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import type { Frame } from "./types";

const MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task";

let landmarkerPromise: Promise<PoseLandmarker> | null = null;
// MediaPipe's VIDEO mode needs timestamps that only ever increase for the life of the landmarker,
// so the clock lives here, shared across every clip analysed in this session.
let lastTs = 0;

// Download progress for the pose model (about 9 MB, only the first time; after that the browser and
// Puttr's offline cache keep it). Screens subscribe to show a progress bar.
const MODEL_BYTES_FALLBACK = 9_400_000;
let modelProgress = 0;
const listeners = new Set<(p: number) => void>();
export function onModelProgress(fn: (p: number) => void) {
  listeners.add(fn);
  fn(modelProgress);
  return () => { listeners.delete(fn); };
}
function setModelProgress(p: number) {
  modelProgress = p;
  listeners.forEach((fn) => fn(p));
}

async function downloadModel(): Promise<Uint8Array> {
  const res = await fetch(MODEL);
  if (!res.ok || !res.body) throw new Error("Puttr couldn't download the body-tracking model. Check your internet connection and try again.");
  const total = Number(res.headers.get("content-length")) || MODEL_BYTES_FALLBACK;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    setModelProgress(Math.min(0.99, got / total));
  }
  const out = new Uint8Array(got);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}

export function loadLandmarker(): Promise<PoseLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const [{ FilesetResolver, PoseLandmarker }, model] = await Promise.all([import("@mediapipe/tasks-vision"), downloadModel()]);
      const fileset = await FilesetResolver.forVisionTasks("/mediapipe");
      const make = (delegate: "GPU" | "CPU") =>
        PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetBuffer: model, delegate },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
      try {
        return await make("GPU");
      } catch {
        return await make("CPU");
      }
    })();
    landmarkerPromise.then(() => setModelProgress(1), () => { landmarkerPromise = null; lastTs = 0; setModelProgress(0); });
  }
  return landmarkerPromise;
}

function seek(video: HTMLVideoElement, t: number) {
  return new Promise<void>((resolve) => {
    const done = () => { video.removeEventListener("seeked", done); resolve(); };
    video.addEventListener("seeked", done);
    video.currentTime = t;
    setTimeout(done, 1500); // never hang on a stubborn seek
  });
}

export type PoseRun = { frames: Frame[]; vt: number[]; pts: number[][] };

/**
 * Samples the video, runs pose detection on each sample and returns pixel landmarks.
 * slowmo: how many times slower than real life the clip plays (1 = normal speed).
 */
export async function runPose(
  video: HTMLVideoElement,
  slowmo: number,
  onProgress: (p: number) => void,
  signal?: AbortSignal,
): Promise<PoseRun> {
  const lm = await loadLandmarker();
  const dur = video.duration;
  if (!Number.isFinite(dur) || dur <= 0) throw new Error("This video has no readable length. Try recording it again.");
  if (dur / slowmo > 15) throw new Error("This clip is longer than 15 seconds of real time. Trim it to just the swing and try again.");
  const step = Math.max(dur / 320, 1 / 60);
  const W = video.videoWidth, H = video.videoHeight;
  const frames: Frame[] = [];
  const vt: number[] = [];
  const pts: number[][] = [];
  for (let t = 0; t < dur; t += step) {
    if (signal?.aborted) throw new Error("Cancelled");
    await seek(video, t);
    lastTs += 33;
    const res = lm.detectForVideo(video, lastTs);
    const p = res.landmarks?.[0];
    if (p) {
      frames.push({ t: t / slowmo, lm: p.map((q) => ({ x: q.x * W, y: q.y * H, v: q.visibility ?? 1 })) });
      vt.push(Number(t.toFixed(3)));
      pts.push(p.flatMap((q) => [Number(q.x.toFixed(3)), Number(q.y.toFixed(3))]));
    } else {
      frames.push({ t: t / slowmo, lm: null });
    }
    onProgress(Math.min(1, t / dur));
  }
  onProgress(1);
  return { frames, vt, pts };
}
