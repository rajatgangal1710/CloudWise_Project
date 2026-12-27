"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function ScalingSimulationChart({ hourly }) {
  return (
    <div className="h-[330px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={hourly} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="cwDemandGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e9f2" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#52607a", fontSize: 11 }}
            axisLine={{ stroke: "#e4e9f2" }}
            tickLine={false}
            interval={2}
          />
          <YAxis
            tick={{ fill: "#52607a", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              border: "1px solid #e4e9f2",
              boxShadow: "0 10px 25px -10px rgba(15,31,75,0.2)",
              fontSize: "12px",
            }}
            formatter={(value, name) => [`${value} instances`, name]}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Area
            type="monotone"
            dataKey="demand"
            name="Actual Demand"
            stroke="#7c3aed"
            strokeWidth={2}
            fill="url(#cwDemandGrad)"
          />
          <Line
            type="stepAfter"
            dataKey="elastic"
            name="Elastic Provisioned"
            stroke="#0f1f4b"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="linear"
            dataKey="fixed"
            name="Fixed Capacity"
            stroke="#f59e0b"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
