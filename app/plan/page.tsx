import type { Metadata } from "next";
import PlanView from "@/components/PlanView";

export const metadata: Metadata = { title: "Practice plan · Puttr" };

export default function Page() {
  return <PlanView />;
}
