"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactCurrency, formatCurrency } from "@/lib/utils/format";

export default function ScenarioCompareChart({
  scenarios,
  currency = "USD",
  convertAmount = (v) => v,
}) {
  const data = scenarios.map((s) => ({
    name: s.name.length > 18 ? `${s.name.slice(0, 16)}…` : s.name,
    "Recommended TCO": Math.round(convertAmount(s.estimatedMonthlyCost)),
    "Elastic Cost": Math.round(convertAmount(s.elasticMonthlyCost)),
    "Fixed Cost": Math.round(convertAmount(s.fixedMonthlyCost)),
  }));

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e9f2" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: "#0f1f4b", fontSize: 11, fontWeight: 600 }}
            axisLine={{ stroke: "#e4e9f2" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatCompactCurrency(v, currency)}
            tick={{ fill: "#52607a", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={68}
          />
          <Tooltip
            formatter={(val, name) => [formatCurrency(val, currency, { decimals: 0 }), name]}
            contentStyle={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              border: "1px solid #e4e9f2",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar dataKey="Recommended TCO" fill="#0f1f4b" radius={[6, 6, 0, 0]} />
          <Bar dataKey="Elastic Cost" fill="#6d28d9" radius={[6, 6, 0, 0]} />
          <Bar dataKey="Fixed Cost" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
