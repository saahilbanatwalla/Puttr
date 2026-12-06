import type { Metadata } from "next";
import { Suspense } from "react";
import SwingDetail from "@/components/SwingDetail";

export const metadata: Metadata = { title: "Swing · Puttr" };

export default function Page() {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <SwingDetail />
    </Suspense>
  );
}
