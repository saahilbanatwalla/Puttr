"use client";
import type { ReactNode } from "react";
import type { Analysis } from "@/lib/types";
import Pager from "./Pager";
import { ResultsChecks, ResultsSummary } from "./Results";

/** Swipe between Summary, All checks and Replay. */
export default function ResultsPager({ a, replay }: { a: Analysis; replay: ReactNode }) {
  return (
    <Pager
      id="results"
      label="Results"
      pages={[
        { id: "summary", tab: "Summary", content: <ResultsSummary a={a} /> },
        { id: "checks", tab: "All checks", content: <ResultsChecks a={a} /> },
        { id: "replay", tab: "Replay", content: <section className="panel">{replay}</section> },
      ]}
    />
  );
}
