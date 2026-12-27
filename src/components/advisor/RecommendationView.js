"use client";

import { CheckCircle2, Cloud, Layers, ShieldCheck, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import ScoreRadarChart from "@/components/charts/ScoreRadarChart";
import { formatCurrency } from "@/lib/utils/format";

function DeltaChip({ label, value }) {
  if (value === 0) return null;
  const positive = value > 0;
  return (
    <span
      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
        positive
          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
          : "bg-rose-50 text-rose-700 border border-rose-200"
      }`}
    >
      {label}: {positive ? `+${value}` : value}
    </span>
  );
}

export default function RecommendationView({ evaluation, currency, convertAmount }) {
  const { advisor, costs } = evaluation;
  const topService = advisor.serviceRanking[0];
  const altService = advisor.serviceRanking[1];
  const topDeploy = advisor.deploymentRanking[0];
  const altDeploy = advisor.deploymentRanking[1];

  const topServiceCost =
    costs.serviceModels.find((s) => s.model === topService.key)?.total ?? 0;
  const topDeployCost =
    costs.deploymentModels.find((d) => d.model === topDeploy.key)?.total ?? 0;

  return (
    <div className="space-y-5">
      {/* Winner Hero Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-900 via-navy-800 to-purple-800 p-6 text-white shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-purple-100">
                <Layers className="h-3 w-3" /> Recommended Service Model
              </span>
              <h3 className="mt-3 text-3xl font-extrabold tracking-tight">
                {topService.key}
              </h3>
              <p className="text-sm font-medium text-purple-100/90">
                {topService.name}
              </p>
            </div>
            <div className="rounded-2xl bg-white/12 px-3.5 py-2 text-right backdrop-blur-sm">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-purple-200">
                Fit Score
              </p>
              <p className="text-2xl font-extrabold">{topService.score}</p>
            </div>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-slate-200">
            {topService.bestFor}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3 text-xs">
            <span className="text-purple-200">
              Est. monthly: <strong className="text-white">{formatCurrency(convertAmount(topServiceCost), currency, { decimals: 0 })}</strong>
            </span>
            <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 font-semibold text-emerald-200">
              +{advisor.serviceConfidenceMargin} pts lead
            </span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-purple-200 bg-white p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-semibold text-purple-800">
                <Cloud className="h-3 w-3" /> Recommended Deployment
              </span>
              <h3 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-900">
                {topDeploy.key}
              </h3>
              <p className="text-sm font-medium text-ink-muted">{topDeploy.name}</p>
            </div>
            <div className="rounded-2xl bg-purple-50 px-3.5 py-2 text-right border border-purple-100">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-purple-700">
                Fit Score
              </p>
              <p className="text-2xl font-extrabold text-purple-800">
                {topDeploy.score}
              </p>
            </div>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-ink-muted">
            {topDeploy.bestFor}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
            <span className="text-ink-muted">
              Est. infra TCO:{" "}
              <strong className="text-navy-900">
                {formatCurrency(convertAmount(topDeployCost), currency, { decimals: 0 })}
              </strong>
            </span>
            <Badge variant="purple">+{advisor.deploymentConfidenceMargin} pts lead</Badge>
          </div>
        </div>
      </div>

      {/* Executive Explanation + Alternative Recommendation */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-navy-100 bg-navy-50/40 lg:col-span-2">
          <CardContent className="flex items-start gap-3 py-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-purple-700" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-purple-700">
                Primary Recommendation Rationale
              </p>
              <p className="mt-1 text-sm leading-relaxed text-navy-900">
                {advisor.summary}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-indigo-200 bg-indigo-50/40">
          <CardContent className="py-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-700">
              Alternative Option
            </p>
            <p className="mt-1 text-base font-extrabold text-navy-900">
              {altService?.key} · {altDeploy?.key}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Fit scores: {altService?.score}/100 ({altService?.key}) and {altDeploy?.score}/100 ({altDeploy?.key}). Consider if team capacity or residency changes.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Score Bars & Radar */}
      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Service & Deployment Fit Scores"
            description="Weighted multi-criteria scores normalized from 12 to 99."
          />
          <CardContent className="space-y-5">
            <div className="space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Service Models
              </p>
              {advisor.serviceRanking.map((item, idx) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-navy-900">
                      {item.key}{" "}
                      <span className="font-normal text-ink-muted">({item.name})</span>
                    </span>
                    <span className="font-bold text-purple-700">{item.score} / 100</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        idx === 0
                          ? "bg-gradient-to-r from-navy-900 to-purple-600"
                          : "bg-slate-400"
                      }`}
                      style={{ width: `${item.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Deployment Models
              </p>
              {advisor.deploymentRanking.map((item, idx) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-navy-900">{item.name}</span>
                    <span className="font-bold text-navy-800">{item.score} / 100</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        idx === 0
                          ? "bg-purple-600"
                          : "bg-navy-600/55"
                      }`}
                      style={{ width: `${item.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Capability Fit Radar"
            description="How IaaS, PaaS, and SaaS compare across six workload dimensions."
          />
          <CardContent>
            <ScoreRadarChart data={advisor.radarDimensions} />
          </CardContent>
        </Card>
      </div>

      {/* Transparent Factor-by-Factor Explanation */}
      <Card>
        <CardHeader
          title="Explainable Scoring Breakdown"
          description="Exact point adjustments explaining why CloudWise ranked each model."
        />
        <CardContent className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900">
              Service Model Drivers
            </h4>
            {advisor.serviceReasons.map((reason) => (
              <div
                key={reason.factor}
                className="rounded-xl border border-border bg-surface/60 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-navy-900">
                    {reason.factor}
                  </span>
                  <Badge variant="navy">{reason.input}</Badge>
                </div>
                <p className="mt-1.5 text-xs text-ink-muted">{reason.impact}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <DeltaChip label="IaaS" value={reason.deltas.IaaS} />
                  <DeltaChip label="PaaS" value={reason.deltas.PaaS} />
                  <DeltaChip label="SaaS" value={reason.deltas.SaaS} />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900">
              Deployment Model Drivers
            </h4>
            {advisor.deploymentReasons.map((reason) => (
              <div
                key={reason.factor}
                className="rounded-xl border border-border bg-surface/60 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-navy-900">
                    {reason.factor}
                  </span>
                  <Badge variant="purple">{reason.input}</Badge>
                </div>
                <p className="mt-1.5 text-xs text-ink-muted">{reason.impact}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <DeltaChip label="Public" value={reason.deltas.Public} />
                  <DeltaChip label="Private" value={reason.deltas.Private} />
                  <DeltaChip label="Hybrid" value={reason.deltas.Hybrid} />
                  <DeltaChip label="Community" value={reason.deltas.Community} />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Pros / Cons Trade-off Comparison */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader title={`Why ${topService.key} (${topService.name})`} />
          <CardContent className="space-y-3 text-xs">
            <p className="text-ink-muted">
              <strong className="text-navy-900">Examples:</strong> {topService.examples}
            </p>
            <div className="space-y-1.5">
              {topService.pros.map((pro) => (
                <div key={pro} className="flex items-start gap-2 text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{pro}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 border-t border-border pt-2.5">
              {topService.cons.map((con) => (
                <div key={con} className="flex items-start gap-2 text-ink-muted">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span>{con}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title={`Why ${topDeploy.name}`} />
          <CardContent className="space-y-3 text-xs">
            <p className="text-ink-muted">
              <strong className="text-navy-900">Examples:</strong> {topDeploy.examples}
            </p>
            <div className="space-y-1.5">
              {topDeploy.pros.map((pro) => (
                <div key={pro} className="flex items-start gap-2 text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{pro}</span>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 border-t border-border pt-2.5">
              {topDeploy.cons.map((con) => (
                <div key={con} className="flex items-start gap-2 text-ink-muted">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span>{con}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
