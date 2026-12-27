"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  Gauge,
  ShieldAlert,
  TrendingDown,
} from "lucide-react";
import { useCloudWise } from "@/components/providers/CloudWiseProvider";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SelectField } from "@/components/ui/FormFields";
import { Alert } from "@/components/ui/Alert";
import HourlyTrafficChart from "@/components/charts/HourlyTrafficChart";
import ScalingSimulationChart from "@/components/charts/ScalingSimulationChart";
import UtilizationChart from "@/components/charts/UtilizationChart";
import FixedVsElasticCostChart from "@/components/charts/FixedVsElasticCostChart";
import { SaveScenarioModal } from "@/components/scenarios/SaveScenarioModal";
import { VM_TIER_OPTIONS, WORKLOAD_PRESETS } from "@/lib/engine/constants";
import { formatCurrency, formatPercent } from "@/lib/utils/format";

export default function ScalingSimulatorPage() {
  const { workload, updateWorkload, setWorkload, evaluation, currency, convertAmount } =
    useCloudWise();
  const [saveOpen, setSaveOpen] = useState(false);

  const { scaling } = evaluation;
  const { metrics } = scaling;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Scaling Simulator"
        description="Simulate 24-hour traffic against elastic auto-scaling and static fixed capacity, tracking utilization, costs, and SLA breaches."
        action={
          <Button variant="gradient" size="sm" onClick={() => setSaveOpen(true)}>
            <BookmarkPlus className="h-4 w-4" />
            Save Simulation
          </Button>
        }
      />

      {/* Template Switcher */}
      <Card>
        <CardHeader
          title="Load 24-Hour Workload Profile"
          description="Quickly swap traffic curves or adjust policy thresholds below."
        />
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {WORKLOAD_PRESETS.map((preset) => {
            const active = workload.name === preset.values.name;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setWorkload(preset.values)}
                className={`cursor-pointer rounded-xl border p-3.5 text-left transition-all ${
                  active
                    ? "border-purple-500 bg-purple-50/75 ring-1 ring-purple-400/40"
                    : "border-border bg-surface/60 hover:border-indigo-200 hover:bg-indigo-50/30"
                }`}
              >
                <p className="text-xs font-bold text-navy-900">{preset.label}</p>
                <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                  {preset.tag}
                </p>
              </button>
            );
          })}
        </CardContent>
      </Card>

      {/* Interactive Controls */}
      <Card>
        <CardHeader
          title="ABES Cloud Scaling Parameters"
          description={`Instance: ${scaling.instanceSpec} · Target utilization: 70% · Minimum: 1 instance · Scale-up delay: 1 hour`}
        />
        <CardContent className="grid items-end gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <SelectField
            label="IaaS VM Tier"
            value={workload.vmTier || "auto"}
            onChange={(val) => updateWorkload({ vmTier: val })}
            options={VM_TIER_OPTIONS.map((v) => ({ value: v.id, label: v.label }))}
          />
          <div className="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs">
            <p className="text-[10px] font-semibold uppercase text-ink-muted">Target Utilization</p>
            <p className="mt-0.5 text-sm font-extrabold text-navy-900">70% (Fixed Rule)</p>
          </div>
          <div className="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs">
            <p className="text-[10px] font-semibold uppercase text-ink-muted">Scale-Up Delay</p>
            <p className="mt-0.5 text-sm font-extrabold text-purple-700">1 Hour Provisioning Lag</p>
          </div>
          <div className="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-xs">
            <p className="text-[10px] font-semibold uppercase text-ink-muted">Fixed Capacity</p>
            <p className="mt-0.5 text-sm font-extrabold text-navy-900">
              {scaling.fixedInstances} instance(s) (24/7 Peak)
            </p>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Monthly Savings (Elastic)"
          value={formatCurrency(convertAmount(metrics.monthlySavings), currency, {
            decimals: 0,
          })}
          subtext={`${formatPercent(metrics.savingsPct)} vs on-demand fixed`}
          icon={TrendingDown}
          tone="emerald"
          badge={<Badge variant="emerald">{scaling.recommendation}</Badge>}
        />
        <StatCard
          label="Resource Utilisation"
          value={formatPercent(metrics.avgElasticUtilization)}
          subtext={`Fixed avg: ${formatPercent(metrics.avgFixedUtilization)}`}
          icon={Gauge}
          tone="purple"
        />
        <StatCard
          label="SLA Compliance"
          value={formatPercent(metrics.slaCompliancePct)}
          subtext={`${metrics.slaBreaches} breach hour(s) in 24h`}
          icon={metrics.slaBreaches > 0 ? AlertTriangle : CheckCircle2}
          tone={metrics.slaBreaches > 0 ? "amber" : "emerald"}
        />
        <StatCard
          label="Over-Provision Waste"
          value={formatPercent(metrics.overProvisioningWastePct)}
          subtext={`Fixed: ${metrics.wastedFixedInstanceHours} wasted · Elastic: ${metrics.wastedElasticInstanceHours}`}
          icon={Activity}
          tone="navy"
        />
      </div>

      {/* Strategy Banner */}
      <Alert variant="purple" title={`Scaling Recommendation: ${scaling.recommendation}`}>
        {scaling.explanation}
      </Alert>

      {/* Charts Grid */}
      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="24-Hour Traffic Profile"
            description="Hourly concurrent users/requests driving instance demand."
          />
          <CardContent>
            <HourlyTrafficChart hourly={scaling.hourly} height={300} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Required vs. Available Instances"
            description="Actual demand vs. elastic auto-scaled capacity vs. fixed provisioning."
          />
          <CardContent>
            <ScalingSimulationChart hourly={scaling.hourly} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Fixed vs. Elastic Hourly Cost"
            description="Hourly spend comparison across the 24-hour cycle."
          />
          <CardContent>
            <FixedVsElasticCostChart
              hourly={scaling.hourly}
              currency={currency}
              convertAmount={convertAmount}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Resource Utilisation %"
            description="Tracks cluster utilization inside your scale-up/scale-down thresholds."
          />
          <CardContent>
            <UtilizationChart
              hourly={scaling.hourly}
              scaleUpThreshold={workload.scaleUpThreshold}
              scaleDownThreshold={workload.scaleDownThreshold}
            />
          </CardContent>
        </Card>
      </div>

      {/* SLA Breach Information */}
      <Card
        className={
          metrics.slaBreaches > 0
            ? "border-amber-200 bg-amber-50/35"
            : "border-emerald-200 bg-emerald-50/35"
        }
      >
        <CardHeader
          title="SLA Breach Analysis"
          description="Detects any hour where available elastic capacity lags behind required demand."
          action={
            <Badge variant={metrics.slaBreaches > 0 ? "amber" : "emerald"}>
              {metrics.slaBreaches > 0
                ? `${metrics.slaBreaches} Under-Provisioned Hour(s)`
                : "100% SLA Compliant"}
            </Badge>
          }
        />
        <CardContent>
          {metrics.slaBreaches === 0 ? (
            <div className="flex items-center gap-3 text-sm text-emerald-900">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <p>
                Every hour from 00:00 to 23:00 met required capacity with zero SLA breaches. Efficiency score:{" "}
                <strong>{metrics.efficiencyScore}/100</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-900">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <p>
                  Rapid demand jumps caused scale-out lag or hit your <strong>Max Instances ({workload.maxInstances})</strong> cap. Raise <strong>Max Instances</strong> or lower <strong>Scale-Up CPU</strong> to eliminate breaches.
                </p>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {metrics.slaBreachDetails.map((b) => (
                  <div
                    key={b.hour}
                    className="rounded-xl border border-amber-200 bg-white p-3 text-xs"
                  >
                    <p className="font-bold text-navy-900">{b.hour}</p>
                    <p className="mt-1 text-ink-muted">
                      Required: <strong>{b.required}</strong> · Available:{" "}
                      <strong className="text-amber-700">{b.available}</strong>
                    </p>
                    <p className="text-[11px] text-rose-700">
                      Deficit: {b.deficitRps} RPS ({b.utilization}% util)
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Hourly Cost & Telemetry Table */}
      <Card>
        <CardHeader
          title="24-Hour Simulation Telemetry"
          description="Hour-by-hour traffic, required vs. available instances, utilization, and cost."
        />
        <div className="max-h-[380px] overflow-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="sticky top-0 border-b border-border bg-surface text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-5 py-3">Hour</th>
                <th className="px-3 py-3 text-right">Traffic</th>
                <th className="px-3 py-3 text-right">Required</th>
                <th className="px-3 py-3 text-right">Available (Elastic)</th>
                <th className="px-3 py-3 text-right">Fixed</th>
                <th className="px-3 py-3 text-right">Elastic Util</th>
                <th className="px-3 py-3 text-right">Fixed Cost</th>
                <th className="px-3 py-3 text-right">Elastic Cost</th>
                <th className="px-3 py-3">Scaling Action</th>
                <th className="px-5 py-3 text-center">SLA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {scaling.hourly.map((h) => (
                <tr key={h.hour} className={h.slaBreach ? "bg-amber-50/40" : "hover:bg-surface/40"}>
                  <td className="px-5 py-2.5 font-bold text-navy-900">{h.label}</td>
                  <td className="px-3 py-2.5 text-right text-ink-muted">
                    {h.traffic.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-purple-700">
                    {h.required}
                  </td>
                  <td className="px-3 py-2.5 text-right font-bold text-navy-900">
                    {h.available}
                  </td>
                  <td className="px-3 py-2.5 text-right text-ink">{h.fixed}</td>
                  <td className="px-3 py-2.5 text-right text-ink">
                    {h.elasticUtilization.toFixed(0)}%
                  </td>
                  <td className="px-3 py-2.5 text-right text-ink-muted">
                    {formatCurrency(convertAmount(h.fixedCost), currency)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold text-navy-900">
                    {formatCurrency(convertAmount(h.elasticCost), currency)}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[10px] text-indigo-700">
                    {h.scalingAction}
                  </td>
                  <td className="px-5 py-2.5 text-center">
                    {h.slaBreach ? (
                      <Badge variant="amber">Breach</Badge>
                    ) : (
                      <Badge variant="emerald">OK</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <SaveScenarioModal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        workload={workload}
      />
    </div>
  );
}
