"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Columns3, Trophy } from "lucide-react";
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
import { useCloudWise } from "@/components/providers/CloudWiseProvider";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { LoadingState } from "@/components/ui/StateViews";
import { DbConnectionNotice } from "@/components/scenarios/SaveScenarioModal";
import ScenarioCompareChart from "@/components/charts/ScenarioCompareChart";
import { buildSampleScenarios } from "@/lib/data/sampleScenarios";
import { formatCurrency, formatPercent } from "@/lib/utils/format";

function CompareContent() {
  const searchParams = useSearchParams();
  const { dbHealth, pricingConfig, currency, convertAmount } = useCloudWise();

  const [dbScenarios, setDbScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");

  const sampleScenarios = useMemo(
    () => buildSampleScenarios(pricingConfig),
    [pricingConfig]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch("/api/scenarios", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data.scenarios) ? data.scenarios : [];
        setDbScenarios(list);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const usingSampleData = !dbHealth.configured || (!loading && dbScenarios.length < 2);
  const available = usingSampleData ? sampleScenarios : dbScenarios;

  useEffect(() => {
    if (available.length < 2) return;
    const idsParam = searchParams.get("ids");
    if (idsParam) {
      const [a, b] = idsParam.split(",").filter(Boolean);
      if (available.some((s) => s.id === a) && available.some((s) => s.id === b) && a !== b) {
        setLeftId(a);
        setRightId(b);
        return;
      }
    }
    if (!available.some((s) => s.id === leftId)) setLeftId(available[0].id);
    if (!available.some((s) => s.id === rightId) || rightId === leftId) {
      setRightId(available[1].id);
    }
  }, [available, searchParams, leftId, rightId]);

  const left = available.find((s) => s.id === leftId) || available[0];
  const right = available.find((s) => s.id === rightId) || available[1];

  const overlayTrafficData = useMemo(() => {
    if (!left || !right) return [];
    const lh = left.evaluationSnapshot?.scaling?.hourly || [];
    const rh = right.evaluationSnapshot?.scaling?.hourly || [];
    return lh.map((h, idx) => ({
      label: h.label,
      [left.name]: h.elasticUtilization,
      [right.name]: rh[idx]?.elasticUtilization ?? 0,
    }));
  }, [left, right]);

  if (loading) return <LoadingState label="Preparing side-by-side comparison..." />;

  const costWinner =
    left && right
      ? left.estimatedMonthlyCost <= right.estimatedMonthlyCost
        ? left
        : right
      : null;

  const savingsWinner =
    left && right
      ? left.savingsPct >= right.savingsPct
        ? left
        : right
      : null;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Compare Scenarios"
        description="Compare two saved workloads side by side across recommendations, monthly costs, and elastic scaling performance."
        action={
          <Link href="/scenarios">
            <Button variant="secondary" size="sm">Manage Saved Scenarios</Button>
          </Link>
        }
      />

      <DbConnectionNotice compact />

      {usingSampleData && (
        <Alert variant="warning" title="Comparing Sample Demonstration Workloads">
          Because fewer than 2 real scenarios are currently saved in Neon PostgreSQL, CloudWise is using built-in sample scenarios evaluated with the real calculation engines.
        </Alert>
      )}

      {/* Side-by-Side Picker */}
      <Card>
        <CardHeader
          title="Select Two Workloads to Compare"
          description="Choose Scenario A and Scenario B to update every metric and overlay chart."
        />
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-navy-900">
              Scenario A
            </label>
            <select
              value={left?.id || ""}
              onChange={(e) => setLeftId(e.target.value)}
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-900 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            >
              {available.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.recommendedServiceModel} · {s.recommendedDeploymentModel})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-purple-700">
              Scenario B
            </label>
            <select
              value={right?.id || ""}
              onChange={(e) => setRightId(e.target.value)}
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm font-semibold text-navy-900 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            >
              {available.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.recommendedServiceModel} · {s.recommendedDeploymentModel})
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {left && right && (
        <>
          {/* Winner Highlights */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="border-emerald-200 bg-emerald-50/40">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                    Lower Monthly Cost
                  </p>
                  <p className="text-base font-bold text-navy-900">{costWinner.name}</p>
                  <p className="text-xs text-ink-muted">
                    Saves{" "}
                    <strong>
                      {formatCurrency(
                        convertAmount(Math.abs(left.estimatedMonthlyCost - right.estimatedMonthlyCost)),
                        currency,
                        { decimals: 0 }
                      )}
                    </strong>
                    /mo compared to the other scenario
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-purple-200 bg-purple-50/40">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
                  <Columns3 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-purple-700">
                    Stronger Elastic Scaling Efficiency
                  </p>
                  <p className="text-base font-bold text-navy-900">{savingsWinner.name}</p>
                  <p className="text-xs text-ink-muted">
                    <strong>{formatPercent(savingsWinner.savingsPct)}</strong> savings from elastic vs. fixed provisioning
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Comparison Charts */}
          <div className="grid gap-5 xl:grid-cols-2">
            <Card>
              <CardHeader
                title="Cost Comparison (Monthly)"
                description="Recommended TCO vs. elastic & fixed compute."
              />
              <CardContent>
                <ScenarioCompareChart
                  scenarios={[left, right]}
                  currency={currency}
                  convertAmount={convertAmount}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader
                title="24-Hour Utilization Overlay"
                description="Compare how steadily each workload utilizes elastic capacity."
              />
              <CardContent>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={overlayTrafficData} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e4e9f2" vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: "#52607a", fontSize: 11 }} interval={2} tickLine={false} />
                      <YAxis domain={[0, 110]} tickFormatter={(v) => `${v}%`} tick={{ fill: "#52607a", fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
                      <Tooltip
                        formatter={(val, name) => [`${val}%`, name]}
                        contentStyle={{
                          backgroundColor: "#ffffff",
                          borderRadius: "12px",
                          border: "1px solid #e4e9f2",
                          fontSize: "12px",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Line type="monotone" dataKey={left.name} stroke="#0f1f4b" strokeWidth={2.5} dot={false} />
                      <Line type="monotone" dataKey={right.name} stroke="#6d28d9" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Side-by-Side Matrix */}
          <Card>
            <CardHeader title="Side-by-Side Specification Matrix" />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-surface text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    <th className="px-6 py-3.5 w-1/3">Attribute</th>
                    <th className="px-4 py-3.5 text-navy-900 w-1/3">{left.name}</th>
                    <th className="px-4 py-3.5 text-purple-800 w-1/3">{right.name}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="px-6 py-3 font-semibold text-ink-muted">Service Model</td>
                    <td className="px-4 py-3"><Badge variant="navy">{left.recommendedServiceModel}</Badge></td>
                    <td className="px-4 py-3"><Badge variant="purple">{right.recommendedServiceModel}</Badge></td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-semibold text-ink-muted">Deployment Model</td>
                    <td className="px-4 py-3 font-bold text-navy-900">{left.recommendedDeploymentModel}</td>
                    <td className="px-4 py-3 font-bold text-navy-900">{right.recommendedDeploymentModel}</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-semibold text-ink-muted">Recommended Monthly Cost</td>
                    <td className="px-4 py-3 text-sm font-extrabold text-navy-900">
                      {formatCurrency(convertAmount(left.estimatedMonthlyCost), currency, { decimals: 0 })}
                    </td>
                    <td className="px-4 py-3 text-sm font-extrabold text-navy-900">
                      {formatCurrency(convertAmount(right.estimatedMonthlyCost), currency, { decimals: 0 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-semibold text-ink-muted">Elastic Monthly Cost</td>
                    <td className="px-4 py-3 font-semibold text-purple-700">
                      {formatCurrency(convertAmount(left.elasticMonthlyCost), currency, { decimals: 0 })}
                    </td>
                    <td className="px-4 py-3 font-semibold text-purple-700">
                      {formatCurrency(convertAmount(right.elasticMonthlyCost), currency, { decimals: 0 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-semibold text-ink-muted">Fixed Monthly Cost</td>
                    <td className="px-4 py-3 text-ink">
                      {formatCurrency(convertAmount(left.fixedMonthlyCost), currency, { decimals: 0 })}
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {formatCurrency(convertAmount(right.fixedMonthlyCost), currency, { decimals: 0 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-semibold text-ink-muted">Elastic Savings %</td>
                    <td className="px-4 py-3 font-bold text-emerald-700">{formatPercent(left.savingsPct)}</td>
                    <td className="px-4 py-3 font-bold text-emerald-700">{formatPercent(right.savingsPct)}</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-semibold text-ink-muted">Avg Elastic Utilization</td>
                    <td className="px-4 py-3 text-ink">
                      {formatPercent(left.evaluationSnapshot?.scaling?.metrics?.avgElasticUtilization ?? 0)}
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {formatPercent(right.evaluationSnapshot?.scaling?.metrics?.avgElasticUtilization ?? 0)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-semibold text-ink-muted">SLA Breaches (24h)</td>
                    <td className="px-4 py-3 text-ink">
                      {left.evaluationSnapshot?.scaling?.metrics?.slaBreaches ?? 0} hr(s)
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {right.evaluationSnapshot?.scaling?.metrics?.slaBreaches ?? 0} hr(s)
                    </td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-semibold text-ink-muted">OS Control / On Campus</td>
                    <td className="px-4 py-3 text-ink-muted">
                      OS: {left.workloadInput?.osControlRequired ? "Yes" : "No"} · Campus:{" "}
                      {left.workloadInput?.dataOnCampus ? "Yes" : "No"}
                    </td>
                    <td className="px-4 py-3 text-ink-muted">
                      OS: {right.workloadInput?.osControlRequired ? "Yes" : "No"} · Campus:{" "}
                      {right.workloadInput?.dataOnCampus ? "Yes" : "No"}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 font-semibold text-ink-muted">Users / Storage / Transfer</td>
                    <td className="px-4 py-3 text-ink-muted">
                      {left.workloadInput?.users?.toLocaleString()} users · {left.workloadInput?.storageGb} GB · {left.workloadInput?.bandwidthGb} GB out
                    </td>
                    <td className="px-4 py-3 text-ink-muted">
                      {right.workloadInput?.users?.toLocaleString()} users · {right.workloadInput?.storageGb} GB · {right.workloadInput?.bandwidthGb} GB out
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

export default function CompareScenariosPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading compare view..." />}>
      <CompareContent />
    </Suspense>
  );
}
