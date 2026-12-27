"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookmarkCheck,
  Cloud,
  DollarSign,
  Gauge,
  Layers,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { useCloudWise } from "@/components/providers/CloudWiseProvider";
import { StatCard } from "@/components/ui/StatCard";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import CostComparisonChart from "@/components/charts/CostComparisonChart";
import HourlyTrafficChart from "@/components/charts/HourlyTrafficChart";
import UtilizationChart from "@/components/charts/UtilizationChart";
import ScalingSimulationChart from "@/components/charts/ScalingSimulationChart";
import { DbConnectionNotice } from "@/components/scenarios/SaveScenarioModal";
import { WORKLOAD_PRESETS } from "@/lib/engine/constants";
import { formatCurrency, formatDate, formatPercent } from "@/lib/utils/format";

export default function DashboardPage() {
  const { workload, evaluation, setWorkload, currency, convertAmount, dbHealth } =
    useCloudWise();
  const [savedScenarios, setSavedScenarios] = useState([]);
  const [loadingScenarios, setLoadingScenarios] = useState(false);

  useEffect(() => {
    if (!dbHealth.configured || !dbHealth.connected) {
      setSavedScenarios([]);
      return;
    }
    let cancelled = false;
    setLoadingScenarios(true);
    fetch("/api/scenarios", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data.scenarios)) {
          setSavedScenarios(data.scenarios);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingScenarios(false);
      });
    return () => {
      cancelled = true;
    };
  }, [dbHealth.configured, dbHealth.connected]);

  const { advisor, costs, scaling } = evaluation;
  const recommendedServiceCost =
    costs.serviceModels.find((m) => m.model === advisor.recommendedServiceModel)
      ?.total ?? costs.lowestServiceCost;

  return (
    <div className="space-y-6">
      {/* Executive Welcome Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-indigo-900 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-purple-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-purple-100 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Cloud Hackathon 2026 · Problem 2
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Cloud decision cockpit for{" "}
              <span className="text-purple-200">{workload.name}</span>
            </h2>
            <p className="text-sm leading-relaxed text-slate-200">
              {advisor.summary}
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                href="/advisor"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-navy-900 shadow-sm transition hover:bg-indigo-50"
              >
                Analyze Workload
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/scaling-simulator"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <Activity className="h-4 w-4" />
                Open Scaling Simulator
              </Link>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-3 sm:w-80">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-purple-200">
                Service Model
              </p>
              <p className="mt-1 text-2xl font-extrabold">
                {advisor.recommendedServiceModel}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-200">
                +{advisor.serviceConfidenceMargin} pt lead
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-purple-200">
                Deployment
              </p>
              <p className="mt-1 text-2xl font-extrabold">
                {advisor.recommendedDeploymentModel}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-200">
                +{advisor.deploymentConfidenceMargin} pt lead
              </p>
            </div>
          </div>
        </div>
      </div>

      <DbConnectionNotice compact />

      {/* 6 Required KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Total Saved Scenarios"
          value={dbHealth.connected ? savedScenarios.length : "0"}
          subtext={
            dbHealth.connected
              ? "Persisted in Neon PostgreSQL"
              : "Connect DB to save scenarios"
          }
          icon={BookmarkCheck}
          tone="navy"
          badge={
            dbHealth.connected ? (
              <Badge variant="emerald">Live DB</Badge>
            ) : (
              <Badge variant="neutral">Local Session</Badge>
            )
          }
        />
        <StatCard
          label="Recommended Service Model"
          value={advisor.recommendedServiceModel}
          subtext={`Fit score ${advisor.serviceScores[advisor.recommendedServiceModel]}/100`}
          icon={Layers}
          tone="purple"
          badge={<Badge variant="purple">Best Fit</Badge>}
        />
        <StatCard
          label="Recommended Deployment"
          value={advisor.recommendedDeploymentModel}
          subtext={`Fit score ${advisor.deploymentScores[advisor.recommendedDeploymentModel]}/100`}
          icon={Cloud}
          tone="navy"
          badge={
            <Badge variant="navy">
              {workload.dataOnCampus ? "On-Campus Rule" : workload.region}
            </Badge>
          }
        />
        <StatCard
          label="Estimated Monthly Cost"
          value={formatCurrency(convertAmount(recommendedServiceCost), currency, {
            decimals: 0,
          })}
          subtext={`Target budget: ${formatCurrency(convertAmount(workload.monthlyBudget), currency, { decimals: 0 })}`}
          icon={DollarSign}
          tone="purple"
          badge={
            <Badge
              variant={
                recommendedServiceCost <= workload.monthlyBudget
                  ? "emerald"
                  : "amber"
              }
            >
              {recommendedServiceCost <= workload.monthlyBudget
                ? "Within budget"
                : "Over target"}
            </Badge>
          }
        />
        <StatCard
          label="Potential Savings"
          value={formatCurrency(convertAmount(scaling.metrics.monthlySavings), currency, {
            decimals: 0,
          })}
          subtext={`${formatPercent(scaling.metrics.savingsPct)} elastic vs. fixed`}
          icon={TrendingDown}
          tone="emerald"
          badge={<Badge variant="emerald">{scaling.peakToTroughRatio}× swing</Badge>}
        />
        <StatCard
          label="Resource Utilisation"
          value={formatPercent(scaling.metrics.avgElasticUtilization)}
          subtext={`Fixed avg: ${formatPercent(scaling.metrics.avgFixedUtilization)}`}
          icon={Gauge}
          tone="amber"
          badge={
            <Badge
              variant={
                scaling.metrics.slaBreaches === 0 ? "emerald" : "amber"
              }
            >
              {scaling.metrics.slaBreaches === 0
                ? "0 SLA breaches"
                : `${scaling.metrics.slaBreaches} lag hrs`}
            </Badge>
          }
        />
      </div>

      {/* 4 Required Charts Grid */}
      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Cloud Cost Comparison"
            description="Itemized monthly TCO across IaaS, PaaS, and SaaS."
            action={
              <Link
                href="/cost-comparison"
                className="text-xs font-semibold text-purple-700 hover:text-purple-800"
              >
                Full breakdown →
              </Link>
            }
          />
          <CardContent>
            <CostComparisonChart
              data={costs.serviceModels}
              currency={currency}
              convertAmount={convertAmount}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Hourly Workload Traffic"
            description={`24-hour demand curve (${workload.concurrentPeakUsers.toLocaleString()} peak concurrent users/req).`}
            action={
              <Link
                href="/advisor"
                className="text-xs font-semibold text-purple-700 hover:text-purple-800"
              >
                Edit 24h values →
              </Link>
            }
          />
          <CardContent>
            <HourlyTrafficChart hourly={scaling.hourly} height={310} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Resource Utilisation"
            description={`Elastic vs. fixed utilization against ${workload.scaleUpThreshold}% / ${workload.scaleDownThreshold}% thresholds.`}
            action={
              <Link
                href="/scaling-simulator"
                className="text-xs font-semibold text-purple-700 hover:text-purple-800"
              >
                Tune thresholds →
              </Link>
            }
          />
          <CardContent>
            <UtilizationChart
              hourly={scaling.hourly}
              scaleUpThreshold={workload.scaleUpThreshold}
              scaleDownThreshold={workload.scaleDownThreshold}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Elastic Scaling Overview"
            description={`Required demand vs. elastic auto-scaled vs. fixed capacity (${scaling.instanceSpec}).`}
            action={
              <Link
                href="/scaling-simulator"
                className="text-xs font-semibold text-purple-700 hover:text-purple-800"
              >
                Run simulator →
              </Link>
            }
          />
          <CardContent>
            <ScalingSimulationChart hourly={scaling.hourly} />
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Templates & Recent Saved Scenarios */}
      <div className="grid gap-5 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader
            title="Switch Workload Template"
            description="Test realistic Hackathon scenarios live across every dashboard chart."
          />
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {WORKLOAD_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setWorkload(preset.values)}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition-all ${
                  workload.name === preset.values.name
                    ? "border-purple-500 bg-purple-50/70 ring-1 ring-purple-400/30"
                    : "border-border bg-surface/50 hover:border-indigo-200 hover:bg-indigo-50/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-navy-900">
                    {preset.label}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] text-ink-muted">
                  {preset.description}
                </p>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader
            title="Recent Saved Scenarios"
            description="Your latest snapshots in Neon PostgreSQL."
            action={
              <Link
                href="/scenarios"
                className="text-xs font-semibold text-purple-700 hover:text-purple-800"
              >
                View all →
              </Link>
            }
          />
          <CardContent>
            {!dbHealth.connected ? (
              <div className="space-y-3 py-4 text-center">
                <BookmarkCheck className="mx-auto h-8 w-8 text-slate-300" />
                <p className="text-xs text-ink-muted">
                  Database not connected. Visit Saved Scenarios to explore clearly labeled sample data or connect Neon in Settings.
                </p>
                <div className="flex justify-center gap-2">
                  <Link href="/scenarios">
                    <Button variant="secondary" size="sm">Preview Samples</Button>
                  </Link>
                  <Link href="/settings">
                    <Button variant="purple" size="sm">Connect DB</Button>
                  </Link>
                </div>
              </div>
            ) : loadingScenarios ? (
              <p className="py-6 text-center text-xs text-ink-muted">
                Loading saved scenarios...
              </p>
            ) : savedScenarios.length === 0 ? (
              <div className="space-y-3 py-4 text-center">
                <p className="text-xs text-ink-muted">
                  No scenarios saved yet. Analyze a workload and save your first snapshot.
                </p>
                <Link href="/advisor">
                  <Button variant="purple" size="sm">Open Workload Advisor</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {savedScenarios.slice(0, 4).map((scenario) => (
                  <Link
                    key={scenario.id}
                    href="/scenarios"
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface/50 px-3.5 py-2.5 transition hover:border-purple-200 hover:bg-purple-50/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-navy-900">
                        {scenario.name}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {scenario.recommendedServiceModel} ·{" "}
                        {scenario.recommendedDeploymentModel} ·{" "}
                        {formatDate(scenario.createdAt)}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-purple-700">
                      {formatCurrency(
                        convertAmount(scenario.estimatedMonthlyCost),
                        currency,
                        { decimals: 0 }
                      )}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
