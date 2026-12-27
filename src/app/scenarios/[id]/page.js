"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Copy,
  Check,
  Printer,
  Trash2,
} from "lucide-react";
import { useCloudWise } from "@/components/providers/CloudWiseProvider";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { LoadingState } from "@/components/ui/StateViews";
import ScalingSimulationChart from "@/components/charts/ScalingSimulationChart";
import CostComparisonChart from "@/components/charts/CostComparisonChart";
import BreakEvenChart from "@/components/charts/BreakEvenChart";
import { evaluateWorkload } from "@/lib/engine/evaluator";
import { formatCurrency, formatDate, formatPercent } from "@/lib/utils/format";

export default function ScenarioDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { setWorkload, currency, convertAmount } = useCloudWise();

  const [scenario, setScenario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetch(`/api/scenarios/${id}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Scenario not found.");
        return data.scenario;
      })
      .then((s) => {
        if (!cancelled) setScenario(s);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  function handleCopyLink() {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleDelete() {
    if (!scenario || !window.confirm(`Delete "${scenario.name}" permanently?`)) return;
    const res = await fetch(`/api/scenarios/${scenario.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/scenarios");
    } else {
      const data = await res.json();
      setError(data.error || "Failed to delete scenario.");
    }
  }

  if (loading) return <LoadingState label="Loading saved scenario from PostgreSQL..." />;

  if (error || !scenario) {
    return (
      <div className="space-y-4">
        <Link href="/scenarios" className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700">
          <ArrowLeft className="h-4 w-4" /> Back to Saved Scenarios
        </Link>
        <Alert variant="error" title="Could not open scenario">
          {error || "Scenario does not exist."}
        </Alert>
      </div>
    );
  }

  const evalData =
    scenario.evaluationSnapshot?.costs && scenario.evaluationSnapshot?.scaling
      ? {
          ...scenario.evaluationSnapshot,
          analysis:
            scenario.evaluationSnapshot.analysis ||
            evaluateWorkload(scenario.workloadInput).analysis,
        }
      : evaluateWorkload(scenario.workloadInput);

  const { advisor, costs, scaling, analysis } = evalData;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/scenarios"
            className="no-print inline-flex items-center gap-1 text-xs font-semibold text-purple-700 hover:text-purple-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Saved Scenarios
          </Link>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-navy-900">
            {scenario.name}
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Saved {formatDate(scenario.createdAt)} · ID: <code>{scenario.id}</code>
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={handleCopyLink}>
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied URL" : "Copy Share URL"}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Export PDF
          </Button>
          <Button
            variant="gradient"
            size="sm"
            onClick={() => {
              setWorkload(scenario.workloadInput);
              router.push("/advisor");
            }}
          >
            <ArrowUpRight className="h-4 w-4" />
            Load in Advisor
          </Button>
          <Button variant="danger" size="sm" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase text-ink-muted">Primary Model</p>
            <p className="mt-1 text-xl font-extrabold text-purple-700">
              {advisor.recommendedServiceModel} · {advisor.recommendedDeploymentModel}
            </p>
            <p className="text-[11px] text-ink-muted">
              Alt: {advisor.alternativeServiceModel} · {advisor.alternativeDeploymentModel}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase text-ink-muted">Est. Monthly Cost</p>
            <p className="mt-1 text-xl font-extrabold text-navy-900">
              {formatCurrency(convertAmount(scenario.estimatedMonthlyCost), currency, { decimals: 0 })}
            </p>
            <p className="text-[11px] text-ink-muted">Cheapest: {costs.lowestOptionLabel}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase text-ink-muted">Elastic Savings</p>
            <p className="mt-1 text-xl font-extrabold text-emerald-700">
              {formatPercent(scaling.metrics.savingsPct)}
            </p>
            <p className="text-[11px] text-ink-muted">
              {formatCurrency(convertAmount(scaling.metrics.monthlySavings), currency, { decimals: 0 })}/mo vs fixed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold uppercase text-ink-muted">SLA Breaches (24h)</p>
            <p className="mt-1 text-xl font-extrabold text-navy-900">
              {scaling.metrics.slaBreaches} hr(s)
            </p>
            <p className="text-[11px] text-ink-muted">
              Compliance: {formatPercent(scaling.metrics.slaCompliancePct)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Monthly Cost Breakdown" />
          <CardContent>
            <CostComparisonChart
              data={costs.serviceModels}
              currency={currency}
              convertAmount={convertAmount}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader title="24-Hour Scaling Simulation" />
          <CardContent>
            <ScalingSimulationChart hourly={scaling.hourly} />
          </CardContent>
        </Card>
      </div>

      {/* Break-even Bonus Chart */}
      {analysis?.breakEven && (
        <Card>
          <CardHeader
            title="36-Month Break-Even Analysis (Cloud vs. On-Premise)"
            description={analysis.breakEven.summary}
          />
          <CardContent>
            <BreakEvenChart
              series={analysis.breakEven.series}
              currency={currency}
              convertAmount={convertAmount}
            />
          </CardContent>
        </Card>
      )}

      {/* Tags & Notes */}
      {(scenario.description || scenario.tags?.length > 0) && (
        <Card>
          <CardContent className="space-y-3 p-5 text-sm">
            {scenario.description && <p className="text-navy-900">{scenario.description}</p>}
            {scenario.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {scenario.tags.map((t) => (
                  <Badge key={t} variant="purple">{t}</Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
