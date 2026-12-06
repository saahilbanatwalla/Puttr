export type Hand = "right" | "left";
export type Club = "driver" | "wood" | "iron" | "wedge";

/** One landmark in pixel coordinates of the source video, with visibility 0–1. */
export type Pt = { x: number; y: number; v: number };

/** One analysed video frame. t = real-world seconds (slow-motion already corrected). */
export type Frame = { t: number; lm: Pt[] | null };

export type Profile = { hand: Hand; heightCm: number };

export type Category = "Setup" | "Backswing" | "Downswing" | "Finish";

export type Metric = {
  key: string;
  label: string;
  category: Category;
  value: number;
  unit: string;
  /** Ideal range in the metric's own unit. */
  lo: number;
  hi: number;
  /** 0–100, or null for info-only metrics such as speed. */
  score: number | null;
  /** -1 below ideal, 0 inside, 1 above. */
  miss: -1 | 0 | 1;
  idealText: string;
  tip: string;
  estimate?: boolean;
  /** Published articles the ideal range and tip come from. */
  sources?: { label: string; url: string }[];
};

export type Phases = { address: number; takeaway: number; top: number; impact: number; finish: number };

export type Analysis = {
  metrics: Metric[];
  overall: number;
  phases: Phases;
  /** Times (s) of the key positions, for jumping the video. */
  phaseTimes: Phases;
  /** Hand path from takeaway to finish, normalised 0–1 to the video frame. */
  handPath: [number, number][];
  handSpeedKmh: number;
  clubSpeedKmh: number;
  tempoRatio: number;
};

export type SwingRecord = {
  id: string;
  createdAt: number;
  club: Club;
  hand: Hand;
  slowmo: number;
  note: string;
  analysis: Analysis;
  thumb: string;
  video?: Blob;
  videoW: number;
  videoH: number;
  /** Compact pose track for replay: video-time seconds + 33×(x,y) normalised. */
  track: { vt: number[]; pts: number[][] };
};
