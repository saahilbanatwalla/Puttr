import type { Metadata } from "next";
import Library from "@/components/Library";

export const metadata: Metadata = { title: "My swings · Puttr" };

export default function Page() {
  return <Library />;
}
