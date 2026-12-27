"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactCurrency, formatCurrency } from "@/lib/utils/format";

const COLORS = {
  Public: "#6d28d9",
  Private: "#0f1f4b",
  Hybrid: "#3659b3",
  Community: "#8b5cf6",
};

export default function DeploymentCostChart({
  data,
  recommendedModel,
  currency = "USD",
  convertAmount = (v) => v,
}) {
  const chartData = data.map((row) => ({
    ...row,
    displayTotal: Math.round(convertAmount(row.total)),
  }));

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 6, right: 24, left: 16, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e9f2" horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={(v) => formatCompactCurrency(v, currency)}
            tick={{ fill: "#52607a", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="model"
            tick={{ fill: "#0f1f4b", fontSize: 12, fontWeight: 600 }}
            axisLine={false}
            tickLine={false}
            width={82}
          />
          <Tooltip
            formatter={(val) => [formatCurrency(val, currency, { decimals: 0 }), "Monthly TCO"]}
            contentStyle={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              border: "1px solid #e4e9f2",
              fontSize: "12px",
            }}
          />
          <Bar dataKey="displayTotal" radius={[0, 8, 8, 0]} barSize={26}>
            {chartData.map((entry) => (
              <Cell
                key={entry.model}
                fill={
                  entry.model === recommendedModel
                    ? "#6d28d9"
                    : COLORS[entry.model] || "#0f1f4b"
                }
                opacity={entry.model === recommendedModel ? 1 : 0.72}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
