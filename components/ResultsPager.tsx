"use client";
import type { ReactNode } from "react";
import type { Analysis } from "@/lib/types";
import Pager from "./Pager";
import { ResultsChecks, ResultsKeyMoves, ResultsSummary } from "./Results";

/** Tabs for Summary, Key moves, All checks and Replay. */
export default function ResultsPager({ a, replay }: { a: Analysis; replay: ReactNode }) {
  return (
    <Pager
      id="results"
      label="Results" tabSize="sm"
      pages={[
        { id: "summary", tab: "Summary", content: <ResultsSummary a={a} /> },
        { id: "moves", tab: "Key moves", content: <ResultsKeyMoves a={a} /> },
        { id: "checks", tab: "All checks", content: <ResultsChecks a={a} /> },
        { id: "replay", tab: "Replay", content: <section className="panel">{replay}</section> },
      ]}
    />
  );
}
