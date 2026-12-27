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
import { formatCurrency } from "@/lib/utils/format";

export default function FixedVsElasticCostChart({
  hourly,
  currency = "USD",
  convertAmount = (v) => v,
}) {
  const data = hourly.map((h) => ({
    label: h.label,
    Fixed: Number(convertAmount(h.fixedCost).toFixed(2)),
    Elastic: Number(convertAmount(h.elasticCost).toFixed(2)),
  }));

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e9f2" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#52607a", fontSize: 10 }}
            axisLine={{ stroke: "#e4e9f2" }}
            tickLine={false}
            interval={2}
          />
          <YAxis
            tick={{ fill: "#52607a", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip
            formatter={(val, name) => [formatCurrency(val, currency), name]}
            contentStyle={{
              backgroundColor: "#ffffff",
              borderRadius: "12px",
              border: "1px solid #e4e9f2",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar dataKey="Fixed" fill="#cbd5e1" radius={[3, 3, 0, 0]} />
          <Bar dataKey="Elastic" fill="#6d28d9" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
