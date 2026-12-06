// Copies MediaPipe's WebAssembly files into /public so Vercel serves them from your own domain.
import { cpSync, existsSync, mkdirSync } from "node:fs";
const src = "node_modules/@mediapipe/tasks-vision/wasm";
const dest = "public/mediapipe";
if (existsSync(src)) {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
  console.log("Copied MediaPipe wasm to public/mediapipe");
}
