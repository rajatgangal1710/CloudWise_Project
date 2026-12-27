"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function UtilizationChart({ hourly, scaleUpThreshold = 70, scaleDownThreshold = 35 }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={hourly} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e9f2" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#52607a", fontSize: 11 }}
            axisLine={{ stroke: "#e4e9f2" }}
            tickLine={false}
            interval={2}
          />
          <YAxis
            domain={[0, 110]}
            tickFormatter={(v) => `${v}%`}
            tick={{ fill: "#52607a", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          <Tooltip
            formatter={(val, name) => [`${val}%`, name]}
            contentStyle={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              border: "1px solid #e4e9f2",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "6px" }} />
          <ReferenceLine
            y={scaleUpThreshold}
            stroke="#dc2626"
            strokeDasharray="4 4"
            label={{ value: "Scale Up", position: "insideTopRight", fill: "#dc2626", fontSize: 10 }}
          />
          <ReferenceLine
            y={scaleDownThreshold}
            stroke="#059669"
            strokeDasharray="4 4"
            label={{ value: "Scale Down", position: "insideBottomRight", fill: "#059669", fontSize: 10 }}
          />
          <Line
            type="monotone"
            dataKey="elasticUtilization"
            name="Elastic Utilization"
            stroke="#6d28d9"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="fixedUtilization"
            name="Fixed Utilization"
            stroke="#94a3b8"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
