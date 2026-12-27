"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function HourlyTrafficChart({ hourly, height = 260 }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={hourly} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="cwTrafficGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.32} />
              <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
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
            width={48}
          />
          <Tooltip
            formatter={(val) => [`${Number(val).toLocaleString()} RPS`, "Incoming Traffic"]}
            contentStyle={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              border: "1px solid #e4e9f2",
              boxShadow: "0 10px 25px -10px rgba(15,31,75,0.2)",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="traffic"
            name="Hourly Traffic"
            stroke="#4f46e5"
            strokeWidth={2.5}
            fill="url(#cwTrafficGrad)"
            activeDot={{ r: 5, fill: "#6d28d9", stroke: "#fff", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
