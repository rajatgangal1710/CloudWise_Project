"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactCurrency, formatCurrency } from "@/lib/utils/format";

export default function BreakEvenChart({
  series,
  currency = "INR",
  convertAmount = (v) => v,
}) {
  const data = (series || []).filter((pt) => pt.month % 3 === 0 || pt.month === 36).map((pt) => ({
    label: pt.label,
    "On-Premise (CapEx+Upkeep)": Math.round(convertAmount(pt.onPremise)),
    "On-Demand IaaS": Math.round(convertAmount(pt.onDemandIaas)),
    "Reserved IaaS": Math.round(convertAmount(pt.reservedIaas)),
    PaaS: Math.round(convertAmount(pt.paas)),
  }));

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 18, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e9f2" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#52607a", fontSize: 11 }}
            axisLine={{ stroke: "#e4e9f2" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatCompactCurrency(v, currency)}
            tick={{ fill: "#52607a", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={72}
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
          <Legend wrapperStyle={{ fontSize: "11px" }} />
          <Line type="monotone" dataKey="On-Premise (CapEx+Upkeep)" stroke="#0f1f4b" strokeWidth={2.5} dot={false} />
          <Line type="monotone" dataKey="On-Demand IaaS" stroke="#6d28d9" strokeWidth={2.2} dot={false} />
          <Line type="monotone" dataKey="Reserved IaaS" stroke="#10b981" strokeWidth={2.2} dot={false} />
          <Line type="monotone" dataKey="PaaS" stroke="#f59e0b" strokeWidth={1.8} strokeDasharray="4 4" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
