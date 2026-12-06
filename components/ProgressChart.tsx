"use client";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { SwingRecord } from "@/lib/types";

export default function ProgressChart({ swings, metric = "overall" }: { swings: SwingRecord[]; metric?: "overall" | "tempo" }) {
  const data = [...swings]
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((s, i) => ({
      n: i + 1,
      date: new Date(s.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }),
      value: metric === "overall" ? s.analysis.overall : s.analysis.tempoRatio,
    }));
  const isScore = metric === "overall";
  const color = isScore ? "#c8f94a" : "#6fe3f0";
  return (
    <div className="h-52 w-full" role="img" aria-label={isScore ? "Swing score over time" : "Tempo over time"}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.1)" vertical={false} />
          <XAxis dataKey="n" tick={{ fill: "#b9cdbe", fontSize: 12 }} tickLine={false} axisLine={{ stroke: "rgba(255,255,255,0.2)" }} />
          <YAxis domain={isScore ? [0, 100] : [0, 5]} tick={{ fill: "#b9cdbe", fontSize: 12 }} tickLine={false} axisLine={false} />
          {!isScore && <ReferenceLine y={3} stroke="rgba(255,255,255,0.45)" strokeDasharray="4 4" label={{ value: "3 : 1", fill: "#b9cdbe", fontSize: 11, position: "insideTopRight" }} />}
          <Tooltip
            cursor={{ stroke: "rgba(255,255,255,0.3)" }}
            contentStyle={{ background: "#0b2513", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 12, color: "#fff" }}
            labelFormatter={(n, p) => `Swing ${n}, ${p?.[0]?.payload?.date ?? ""}`}
            formatter={(v) => [isScore ? `${v} / 100` : `${v} : 1`, isScore ? "Score" : "Tempo"]}
          />
          <Line type="monotone" dataKey="value" stroke={color} strokeWidth={3} dot={{ r: 4, fill: color, strokeWidth: 0 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
