"use client";

import { useState } from "react";
import {
  BookmarkPlus,
  CheckCircle2,
  HardDrive,
  Info,
  Layers,
  Printer,
  Server,
  TrendingDown,
} from "lucide-react";
import { useCloudWise } from "@/components/providers/CloudWiseProvider";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SelectField, SliderInput } from "@/components/ui/FormFields";
import CostComparisonChart from "@/components/charts/CostComparisonChart";
import DeploymentCostChart from "@/components/charts/DeploymentCostChart";
import BreakEvenChart from "@/components/charts/BreakEvenChart";
import { SaveScenarioModal } from "@/components/scenarios/SaveScenarioModal";
import { VM_TIER_OPTIONS } from "@/lib/engine/constants";
import { formatCurrency } from "@/lib/utils/format";

export default function CostComparisonPage() {
  const { workload, updateWorkload, evaluation, currency, convertAmount } =
    useCloudWise();
  const [saveOpen, setSaveOpen] = useState(false);

  const { costs, advisor, analysis } = evaluation;
  const highestCost = costs.highestServiceCost;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Cost Comparison (ABES Cloud Rate Card)"
        description="30-day billing period (720 hours) in INR comparing On-Demand IaaS, Reserved IaaS (40% off), PaaS, SaaS, and On-Premise."
        action={
          <>
            <Button variant="secondary" size="sm" className="no-print" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Export PDF
            </Button>
            <Button variant="gradient" size="sm" className="no-print" onClick={() => setSaveOpen(true)}>
              <BookmarkPlus className="h-4 w-4" />
              Save Cost Snapshot
            </Button>
          </>
        }
      />

      {/* Live Resource Controls */}
      <Card>
        <CardHeader
          title="Adjust Workload & Rate Card Inputs"
          description={`Peak incoming traffic: ${costs.peakRps} RPS · Active VM tier: ${costs.vmTier.name} (${costs.vmTier.capacityRps} RPS)`}
        />
        <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <SelectField
            label="IaaS VM Tier"
            value={workload.vmTier || "auto"}
            onChange={(val) => updateWorkload({ vmTier: val })}
            options={VM_TIER_OPTIONS.map((v) => ({ value: v.id, label: v.label }))}
          />
          <SliderInput
            label="Number of Users"
            value={workload.users}
            min={1}
            max={10000}
            step={10}
            onChange={(val) => updateWorkload({ users: val })}
          />
          <SliderInput
            label="Storage (₹2/GB/mo)"
            value={workload.storageGb}
            min={0}
            max={10000}
            step={50}
            suffix="GB"
            onChange={(val) => updateWorkload({ storageGb: val })}
          />
          <SliderInput
            label="Data Transfer Out (₹5/GB)"
            value={workload.bandwidthGb}
            min={0}
            max={10000}
            step={50}
            suffix="GB"
            onChange={(val) => updateWorkload({ bandwidthGb: val })}
          />
        </CardContent>
      </Card>

      {/* Top 3 Service Model Cost Comparison Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {costs.serviceModels.map((item) => {
          const isCheapest = item.model === costs.lowestServiceModel;
          const isRecommended = item.model === advisor.recommendedServiceModel;
          const savingsVsHighest = Math.max(0, highestCost - item.total);
          return (
            <Card
              key={item.model}
              className={`relative overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] ${
                isCheapest
                  ? "border-emerald-300 ring-1 ring-emerald-200"
                  : isRecommended
                    ? "border-purple-300 ring-1 ring-purple-200"
                    : ""
              }`}
            >
              {isCheapest && (
                <div className="bg-emerald-600 px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  Cheapest Service Model
                </div>
              )}
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-navy-900">
                      {item.label}
                    </h3>
                    <p className="text-[11px] text-ink-muted">{item.vmTier}</p>
                  </div>
                  {isRecommended && <Badge variant="purple">Recommended</Badge>}
                </div>

                <div>
                  <p className="text-3xl font-extrabold tracking-tight text-navy-900">
                    {formatCurrency(convertAmount(item.total), currency, { decimals: 0 })}
                    <span className="text-xs font-medium text-ink-muted"> /mo</span>
                  </p>
                  {savingsVsHighest > 0 ? (
                    <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Saves {formatCurrency(convertAmount(savingsVsHighest), currency, { decimals: 0 })}/mo vs highest
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-ink-muted">
                      Highest monthly total among IaaS / PaaS / SaaS
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 border-t border-border pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Compute (720h)</span>
                    <span className="font-semibold text-navy-900">
                      {formatCurrency(convertAmount(item.compute), currency, { decimals: 0 })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Storage</span>
                    <span className="font-semibold text-navy-900">
                      {formatCurrency(convertAmount(item.storage), currency, { decimals: 0 })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Data Transfer Out</span>
                    <span className="font-semibold text-navy-900">
                      {formatCurrency(convertAmount(item.network), currency, { decimals: 0 })}
                    </span>
                  </div>
                  {item.licensing > 0 && (
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Per-User Subscription</span>
                      <span className="font-semibold text-purple-700">
                        {formatCurrency(convertAmount(item.licensing), currency, { decimals: 0 })}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Cheapest Overall Option"
          value={formatCurrency(convertAmount(costs.lowestOptionCost), currency, { decimals: 0 })}
          subtext={costs.lowestOptionLabel}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Reserved IaaS Savings"
          value={formatCurrency(convertAmount(costs.reservedSavings), currency, { decimals: 0 })}
          subtext="40% discount on 720h compute"
          icon={TrendingDown}
          tone="purple"
        />
        <StatCard
          label="On-Premise Hardware"
          value={formatCurrency(convertAmount(costs.onPremOneTimeHardware), currency, { decimals: 0 })}
          subtext={`One-time (${costs.onPremServers} server) · ${formatCurrency(convertAmount(costs.onPremMonthlyAmortization), currency, { decimals: 0 })}/mo amort.`}
          icon={HardDrive}
          tone="navy"
        />
        <StatCard
          label="Billing Period"
          value={`${costs.billingPeriodHours} hrs`}
          subtext={`Peak: ${costs.peakRps} RPS · ${costs.iaasInstances} IaaS / ${costs.paasInstances} PaaS inst`}
          icon={Server}
          tone="amber"
        />
      </div>

      {/* Complete 5-Option ABES Rate Card Table */}
      <Card>
        <CardHeader
          title="All 5 Expenditure Options — Detailed Pricing Table"
          description="Compute, storage, transfer, per-user licensing, one-time CapEx, monthly amortisation, and upkeep shown separately."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface/80 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                <th className="px-5 py-3">Option</th>
                <th className="px-3 py-3 text-right">Compute</th>
                <th className="px-3 py-3 text-right">Storage</th>
                <th className="px-3 py-3 text-right">Transfer</th>
                <th className="px-3 py-3 text-right">SaaS / Seat</th>
                <th className="px-3 py-3 text-right">Amort. / Upkeep</th>
                <th className="px-5 py-3 text-right">Monthly Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {costs.allOptions.map((opt) => {
                const isCheapest = opt.label === costs.lowestOptionLabel;
                return (
                  <tr
                    key={opt.id}
                    className={isCheapest ? "bg-emerald-50/45" : "hover:bg-surface/40"}
                  >
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-navy-900">{opt.label}</span>
                        {isCheapest && <Badge variant="emerald">Cheapest</Badge>}
                      </div>
                      <p className="mt-0.5 text-[11px] text-ink-muted">{opt.spec}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-[10px] text-indigo-700">
                        <Info className="h-3 w-3 shrink-0" />
                        {opt.formula}
                      </p>
                      {opt.oneTimeHardware > 0 && (
                        <p className="mt-1 text-[10px] font-semibold text-amber-800">
                          One-time purchase: {formatCurrency(convertAmount(opt.oneTimeHardware), currency, { decimals: 0 })} (amortised over 36 months)
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-4 text-right font-medium text-ink">
                      {formatCurrency(convertAmount(opt.compute), currency, { decimals: 0 })}
                    </td>
                    <td className="px-3 py-4 text-right font-medium text-ink">
                      {formatCurrency(convertAmount(opt.storage), currency, { decimals: 0 })}
                    </td>
                    <td className="px-3 py-4 text-right font-medium text-ink">
                      {formatCurrency(convertAmount(opt.transfer), currency, { decimals: 0 })}
                    </td>
                    <td className="px-3 py-4 text-right font-medium text-purple-700">
                      {formatCurrency(convertAmount(opt.licensing), currency, { decimals: 0 })}
                    </td>
                    <td className="px-3 py-4 text-right font-medium text-ink">
                      {opt.monthlyAmortization > 0 ? (
                        <div>
                          <div>{formatCurrency(convertAmount(opt.monthlyAmortization), currency, { decimals: 0 })} amort.</div>
                          <div className="text-[10px] text-ink-muted">
                            + {formatCurrency(convertAmount(opt.monthlyUpkeep), currency, { decimals: 0 })} upkeep
                          </div>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-5 py-4 text-right text-base font-extrabold text-navy-900">
                      {formatCurrency(convertAmount(opt.total), currency, { decimals: 0 })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Charts */}
      <div className="grid gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            title="Monthly Cost Breakdown Bar Chart"
            description="Stacked view across compute, storage, transfer, and per-user SaaS licensing."
          />
          <CardContent>
            <CostComparisonChart
              data={costs.serviceModels}
              currency={currency}
              convertAmount={convertAmount}
            />
          </CardContent>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader
            title="Deployment Model Comparison"
            description="Public, Private (On-Premise), Hybrid, and Community monthly TCO."
          />
          <CardContent>
            <DeploymentCostChart
              data={costs.deploymentModels}
              recommendedModel={advisor.recommendedDeploymentModel}
              currency={currency}
              convertAmount={convertAmount}
            />
          </CardContent>
        </Card>
      </div>

      {/* Bonus Features: Break-Even Analysis & Mixed Reserved + On-Demand Strategy */}
      {analysis?.breakEven && (
        <div className="grid gap-5 xl:grid-cols-12">
          <Card className="xl:col-span-8">
            <CardHeader
              title="Bonus: 36-Month Break-Even Analysis (Cloud vs. On-Premise)"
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

          <Card className="border-purple-200 bg-purple-50/35 xl:col-span-4">
            <CardHeader
              title="Bonus: Mixed Instance Strategy"
              description="Optimal blend of Reserved base (40% off) + elastic On-Demand burst."
            />
            <CardContent className="space-y-3 text-xs">
              <div className="rounded-xl border border-purple-200 bg-white p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-purple-700">
                  Recommended Base
                </p>
                <p className="mt-1 text-2xl font-extrabold text-navy-900">
                  {analysis.mixedStrategy.optimal?.reservedBase ?? 0} Reserved
                  <span className="text-sm font-medium text-ink-muted"> + Burst</span>
                </p>
                <p className="mt-1 font-semibold text-emerald-700">
                  {formatCurrency(convertAmount(analysis.mixedStrategy.optimal?.totalMonthly ?? 0), currency, { decimals: 0 })}/mo total compute
                </p>
              </div>
              <p className="leading-relaxed text-ink-muted">
                {analysis.mixedStrategy.summary}
              </p>
              <div className="space-y-1.5 border-t border-purple-200/70 pt-3">
                <div className="flex justify-between">
                  <span className="text-ink-muted">Reserved Base / mo</span>
                  <strong>
                    {formatCurrency(convertAmount(analysis.mixedStrategy.optimal?.reservedMonthly ?? 0), currency, { decimals: 0 })}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">On-Demand Burst / mo</span>
                  <strong>
                    {formatCurrency(convertAmount(analysis.mixedStrategy.optimal?.onDemandBurstMonthly ?? 0), currency, { decimals: 0 })}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">vs. Pure Elastic</span>
                  <strong className="text-emerald-700">
                    {formatCurrency(convertAmount(analysis.mixedStrategy.savingsVsElastic ?? 0), currency, { decimals: 0 })}
                  </strong>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Explicit Assumptions */}
      <Card className="border-indigo-100 bg-indigo-50/40">
        <CardHeader
          title="Billing Assumptions & Transparency Notes"
          description="Every rate strictly follows the ABES Cloud Rate Card."
        />
        <CardContent>
          <ul className="grid gap-2 text-xs text-navy-900 md:grid-cols-2">
            {(costs.assumptions || []).map((note) => (
              <li key={note} className="flex items-start gap-2">
                <Layers className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <SaveScenarioModal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        workload={workload}
      />
    </div>
  );
}
