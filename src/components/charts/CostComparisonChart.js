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

export default function CostComparisonChart({ data, currency = "USD", convertAmount = (v) => v }) {
  const chartData = data.map((row) => ({
    model: row.model,
    Compute: Math.round(convertAmount(row.compute)),
    Storage: Math.round(convertAmount(row.storage)),
    Network: Math.round(convertAmount(row.network)),
    Licensing: Math.round(convertAmount(row.licensing)),
    Operations: Math.round(convertAmount(row.operations)),
    total: Math.round(convertAmount(row.total)),
  }));

  return (
    <div className="h-[310px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e9f2" vertical={false} />
          <XAxis
            dataKey="model"
            tick={{ fill: "#0f1f4b", fontSize: 12, fontWeight: 600 }}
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
              boxShadow: "0 10px 25px -10px rgba(15,31,75,0.2)",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Bar dataKey="Compute" stackId="a" fill="#0f1f4b" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Storage" stackId="a" fill="#3659b3" />
          <Bar dataKey="Network" stackId="a" fill="#6d28d9" />
          <Bar dataKey="Licensing" stackId="a" fill="#a78bfa" />
          <Bar dataKey="Operations" stackId="a" fill="#94a3b8" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
