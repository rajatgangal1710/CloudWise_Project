"use client";

import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

export default function ScoreRadarChart({ data }) {
  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="60%" margin={{ top: 8, right: 28, bottom: 8, left: 28 }}>
          <PolarGrid stroke="#e2e8f0" />
          <PolarAngleAxis
            dataKey="dimension"
            tick={{ fill: "#0f1f4b", fontSize: 11, fontWeight: 600 }}
          />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              border: "1px solid #e4e9f2",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Radar
            name="IaaS"
            dataKey="IaaS"
            stroke="#0f1f4b"
            fill="#0f1f4b"
            fillOpacity={0.14}
            strokeWidth={2}
          />
          <Radar
            name="PaaS"
            dataKey="PaaS"
            stroke="#6d28d9"
            fill="#6d28d9"
            fillOpacity={0.2}
            strokeWidth={2}
          />
          <Radar
            name="SaaS"
            dataKey="SaaS"
            stroke="#0ea5e9"
            fill="#0ea5e9"
            fillOpacity={0.12}
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
