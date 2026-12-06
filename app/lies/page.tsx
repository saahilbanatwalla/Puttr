import type { Metadata } from "next";
import Lies from "@/components/Lies";

export const metadata: Metadata = { title: "Lies · Puttr" };

export default function Page() {
  return <Lies />;
}
