"use client";

import {
  COMPLIANCE_LEVELS,
  INDUSTRIES,
  VM_TIER_OPTIONS,
  WORKLOAD_PRESETS,
  WORKLOAD_TYPES,
} from "@/lib/engine/constants";
import { SelectField, SliderInput, TextField } from "@/components/ui/FormFields";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { formatHourLabel } from "@/lib/utils/format";
import { RotateCcw, Sparkles } from "lucide-react";

function YesNoToggle({ label, description, value, onChange }) {
  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-surface/60 p-3.5 sm:flex-row sm:items-center">
      <div className="min-w-0">
        <p className="text-xs font-bold text-navy-900">{label}</p>
        <p className="mt-0.5 text-[11px] text-ink-muted">{description}</p>
      </div>
      <div className="inline-flex shrink-0 overflow-hidden rounded-lg border border-border bg-white p-0.5">
        <button
          type="button"
          onClick={() => onChange(true)}
          className={`cursor-pointer rounded-md px-3 py-1 text-xs font-bold transition ${
            value
              ? "bg-navy-900 text-white shadow-sm"
              : "text-ink-muted hover:text-navy-900"
          }`}
        >
          Yes
        </button>
        <button
          type="button"
          onClick={() => onChange(false)}
          className={`cursor-pointer rounded-md px-3 py-1 text-xs font-bold transition ${
            !value
              ? "bg-indigo-100 text-indigo-900"
              : "text-ink-muted hover:text-navy-900"
          }`}
        >
          No
        </button>
      </div>
    </div>
  );
}

export default function WorkloadForm({
  workload,
  onChange,
  onApplyPreset,
  onReset,
  onAnalyze,
  analyzing,
  validationErrors = [],
}) {
  const hourly = Array.isArray(workload.hourlyTraffic) && workload.hourlyTraffic.length === 24
    ? workload.hourlyTraffic
    : Array(24).fill(100);
  const maxHourVal = Math.max(1, ...hourly);

  function updateHourValue(hourIdx, rawVal) {
    const parsed = Math.max(0, Math.round(Number(rawVal) || 0));
    const next = [...hourly];
    next[hourIdx] = parsed;
    onChange({
      hourlyTraffic: next,
      concurrentPeakUsers: Math.max(1, ...next),
    });
  }

  return (
    <div className="space-y-5">
      {/* 5 Required Workload Templates */}
      <Card>
        <CardHeader
          title="Workload Templates"
          description="Select a template to automatically populate realistic, editable values."
          action={
            <Button variant="ghost" size="sm" onClick={onReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          }
        />
        <CardContent className="pt-4">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {WORKLOAD_PRESETS.map((preset) => {
              const active = workload.name === preset.values.name;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.values)}
                  className={`cursor-pointer rounded-xl border p-3 text-left transition-all ${
                    active
                      ? "border-purple-500 bg-purple-50/75 ring-1 ring-purple-500/30 shadow-sm"
                      : "border-border bg-surface/60 hover:border-indigo-200 hover:bg-indigo-50/40"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-navy-900">
                      {preset.label}
                    </span>
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-purple-100 bg-white px-2 py-0.5 text-[10px] font-semibold text-purple-700">
                      {preset.tag}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] text-ink-muted">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Core Parameters */}
      <Card>
        <CardHeader
          title="1. Workload Requirements"
          description="Specify users, workload type, storage, transfer, and cloud region."
        />
        <CardContent className="space-y-4">
          {validationErrors.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              <p className="font-bold">Please review the following inputs:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {validationErrors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Workload Name"
              value={workload.name}
              onChange={(val) => onChange({ name: val })}
              placeholder="e.g., Campus ERP Portal"
              className="sm:col-span-2"
            />
            <SelectField
              label="Workload Type"
              value={workload.workloadType}
              onChange={(val) => onChange({ workloadType: val })}
              options={WORKLOAD_TYPES.map((w) => ({ value: w.id, label: w.label }))}
            />
            <SelectField
              label="Industry Sector"
              value={workload.industry}
              onChange={(val) => onChange({ industry: val })}
              options={INDUSTRIES.map((i) => ({ value: i.id, label: i.label }))}
            />
            <SliderInput
              label="Number of Users"
              value={workload.users}
              min={10}
              max={50000}
              step={50}
              onChange={(val) => onChange({ users: val })}
            />
            <SelectField
              label="ABES IaaS VM Tier"
              value={workload.vmTier || "auto"}
              onChange={(val) => onChange({ vmTier: val })}
              options={VM_TIER_OPTIONS.map((v) => ({
                value: v.id,
                label: v.label,
              }))}
            />
            <SliderInput
              label="Storage Requirement (₹2/GB)"
              value={workload.storageGb}
              min={0}
              max={20000}
              step={50}
              suffix="GB"
              onChange={(val) => onChange({ storageGb: val })}
            />
            <SliderInput
              label="Data Transfer Out (₹5/GB)"
              value={workload.bandwidthGb}
              min={0}
              max={20000}
              step={50}
              suffix="GB"
              onChange={(val) => onChange({ bandwidthGb: val })}
            />
            <SliderInput
              label="Peak Compute"
              value={workload.computeVcpu}
              min={2}
              max={128}
              step={2}
              suffix="vCPU"
              onChange={(val) => onChange({ computeVcpu: val })}
            />
            <SliderInput
              label="Peak Memory"
              value={workload.memoryGb}
              min={4}
              max={512}
              step={4}
              suffix="GB"
              onChange={(val) => onChange({ memoryGb: val })}
            />
          </div>
        </CardContent>
      </Card>

      {/* 24 Hourly Traffic Values */}
      <Card>
        <CardHeader
          title="2. 24 Hourly Request Rates (RPS)"
          description={`Edit each hour (00:00–23:00) in requests/second. Peak: ${Math.max(...hourly).toLocaleString()} RPS · Avg: ${Math.round(hourly.reduce((a, b) => a + b, 0) / 24).toLocaleString()} RPS`}
        />
        <CardContent className="space-y-4">
          {/* Live mini bar preview */}
          <div className="flex h-24 items-end gap-1 rounded-xl border border-border bg-surface p-3">
            {hourly.map((val, idx) => (
              <div
                key={idx}
                className="group relative flex flex-1 flex-col items-center justify-end h-full"
                title={`${formatHourLabel(idx)}: ${val}`}
              >
                <div
                  className="w-full rounded-t-sm bg-gradient-to-t from-navy-900 to-purple-500 transition-all duration-200 group-hover:from-indigo-700 group-hover:to-purple-400"
                  style={{ height: `${Math.max(6, (val / maxHourVal) * 100)}%` }}
                />
              </div>
            ))}
          </div>

          {/* Editable 24-input grid */}
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {hourly.map((val, idx) => (
              <label
                key={idx}
                className="flex flex-col rounded-lg border border-border bg-surface/50 px-2 py-1.5 focus-within:border-purple-500 focus-within:bg-white focus-within:ring-1 focus-within:ring-purple-400"
              >
                <span className="text-[10px] font-semibold text-ink-muted">
                  {formatHourLabel(idx)}
                </span>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={val}
                  onChange={(e) => updateHourValue(idx, e.target.value)}
                  className="w-full bg-transparent text-xs font-bold text-navy-900 focus:outline-none"
                />
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Governance, OS Control & On-Campus Residency */}
      <Card>
        <CardHeader
          title="3. Control, Residency & Strategy"
          description="Key architectural rules driving IaaS vs. PaaS vs. SaaS and deployment selection."
        />
        <CardContent className="space-y-4">
          <YesNoToggle
            label="OS-level control required?"
            description="Requires custom kernels, root access, system daemons, or specialized binaries."
            value={Boolean(workload.osControlRequired)}
            onChange={(val) => onChange({ osControlRequired: val })}
          />
          <YesNoToggle
            label="Data must stay on campus?"
            description="Strict on-premise / campus data residency favors Private or Hybrid Cloud."
            value={Boolean(workload.dataOnCampus)}
            onChange={(val) => onChange({ dataOnCampus: val })}
          />

          <YesNoToggle
            label="Managed app infrastructure preferred?"
            description="Prefer managed runtimes & automated deployments over managing VMs (favours PaaS)."
            value={Boolean(workload.managedPreferred)}
            onChange={(val) => onChange({ managedPreferred: val })}
          />
          <YesNoToggle
            label="Ready-to-use software preferred?"
            description="Prefer turnkey subscriptions billed per user at ₹150/user/mo (favours SaaS)."
            value={Boolean(workload.readyToUsePreferred)}
            onChange={(val) => onChange({ readyToUsePreferred: val })}
          />
          <div className="grid gap-4 pt-2 sm:grid-cols-2">
            <SliderInput
              label="Engineering Team Size"
              value={workload.teamSize}
              min={1}
              max={40}
              suffix="devs"
              onChange={(val) => onChange({ teamSize: val })}
            />
            <SelectField
              label="Compliance Level"
              value={workload.complianceLevel}
              onChange={(val) => onChange({ complianceLevel: val })}
              options={COMPLIANCE_LEVELS.map((c) => ({ value: c.id, label: c.label }))}
            />
            <SliderInput
              label="Monthly Budget Target"
              value={workload.monthlyBudget}
              min={1000}
              max={200000}
              step={1000}
              suffix="INR"
              onChange={(val) => onChange({ monthlyBudget: val })}
            />
            <SliderInput
              label="Time-to-Market Urgency"
              value={workload.timeToMarket}
              min={1}
              max={5}
              suffix="/ 5"
              onChange={(val) => onChange({ timeToMarket: val })}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-surface/50 p-3 text-xs">
              <input
                type="checkbox"
                checked={workload.hasLegacySystems}
                onChange={(e) => onChange({ hasLegacySystems: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded accent-purple-700"
              />
              <span>
                <strong className="block text-navy-900">Legacy System Integration</strong>
                <span className="text-[11px] text-ink-muted">Connects to on-prem ERP/mainframes</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-surface/50 p-3 text-xs">
              <input
                type="checkbox"
                checked={workload.sharedConsortium}
                onChange={(e) => onChange({ sharedConsortium: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded accent-purple-700"
              />
              <span>
                <strong className="block text-navy-900">Shared Consortium</strong>
                <span className="text-[11px] text-ink-muted">Co-governed by partner organizations</span>
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
            <Button variant="secondary" onClick={onReset}>
              <RotateCcw className="h-4 w-4" />
              Reset Form
            </Button>
            <Button variant="gradient" size="lg" onClick={onAnalyze} disabled={analyzing}>
              <Sparkles className="h-4 w-4" />
              {analyzing ? "Analyzing Workload..." : "Analyze Workload"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
