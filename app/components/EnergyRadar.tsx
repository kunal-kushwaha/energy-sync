"use client";

import { useMemo } from "react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend, Tooltip } from "recharts";

const INSIGHTS_COLORS = { coolBlue: "#00A3E0", earthGreen: "#78BE20", sunshineYellow: "#FFCD00", fieryRed: "#E4002B" } as const;
const RADAR_KEYS = ["coolBlue", "earthGreen", "sunshineYellow", "fieryRed"] as const;
const LABELS: Record<(typeof RADAR_KEYS)[number], string> = {
  coolBlue: "Cool Blue",
  earthGreen: "Earth Green",
  sunshineYellow: "Sunshine Yellow",
  fieryRed: "Fiery Red",
};

type ColourScores = { coolBlue?: number; earthGreen?: number; sunshineYellow?: number; fieryRed?: number };

function computeCompatibility(draft: ColourScores, target: ColourScores): number {
  let sum = 0;
  let count = 0;
  RADAR_KEYS.forEach((k) => {
    const d = draft[k] ?? 0;
    const t = target[k] ?? 0;
    sum += 100 - Math.min(100, Math.abs(d - t));
    count++;
  });
  return count ? Math.round(sum / count) : 0;
}

export function EnergyRadar({
  draftEnergy,
  targetEnergy,
  className = "",
}: {
  draftEnergy: ColourScores;
  targetEnergy: ColourScores | null;
  className?: string;
}) {
  const { data, compatibility } = useMemo(() => {
    const data = RADAR_KEYS.map((key) => ({
      subject: LABELS[key],
      key,
      target: targetEnergy?.[key] ?? 0,
      draft: draftEnergy[key] ?? 0,
      fullMark: 100,
    }));
    const compatibility = targetEnergy ? computeCompatibility(draftEnergy, targetEnergy) : null;
    return { data, compatibility };
  }, [draftEnergy, targetEnergy]);

  return (
    <div className={`relative ${className}`}>
      {compatibility != null && (
        <div className="absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center">
          <span className="text-2xl font-bold text-white drop-shadow-md sm:text-3xl">{compatibility}%</span>
          <span className="text-xs font-medium text-white/70">match</span>
          <span className="mt-1 h-2 w-12 rounded-full bg-white/20 animate-pulse-slow" aria-hidden />
        </div>
      )}
      <ResponsiveContainer width="100%" height={280}>
        <RadarChart data={data} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
          <PolarGrid stroke="rgba(255,255,255,0.2)" />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: "rgba(255,255,255,0.9)", fontSize: 11 }}
            tickLine={false}
          />
          <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 10 }} />
          {targetEnergy && (
            <Radar
              name="Recipient"
              dataKey="target"
              stroke="transparent"
              fill="rgba(255,255,255,0.2)"
              fillOpacity={1}
            />
          )}
          <Radar
            name="Your draft"
            dataKey="draft"
            stroke="#00A3E0"
            strokeWidth={2}
            fill="transparent"
            filter="drop-shadow(0 0 8px rgba(0,163,224,0.6))"
          />
          <Tooltip
            contentStyle={{ backgroundColor: "rgba(15,23,42,0.95)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: "8px" }}
            labelStyle={{ color: "rgba(255,255,255,0.9)" }}
            formatter={(value: number) => [value + "%", ""]}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px" }}
            formatter={() => ""}
            iconSize={0}
          />
        </RadarChart>
      </ResponsiveContainer>
      <div className="mt-2 flex justify-center gap-4 text-xs text-white/60">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded bg-white/20" /> Recipient
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-4 rounded border-2 border-[#00A3E0] bg-transparent" /> Your draft
        </span>
      </div>
    </div>
  );
}
