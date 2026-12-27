"use client";

import { Activity, Calculator, Cloud, Code2, Cpu, ShieldCheck } from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import {
  ABES_RATE_CARD,
  DEPLOYMENT_MODEL_INFO,
  SERVICE_MODEL_INFO,
} from "@/lib/engine/constants";

const RECOMMENDATION_RULES = [
  {
    rule: "OS-Level Control Required = Yes",
    effect: "IaaS +30, PaaS −12, SaaS −24",
    reason: "Custom kernels, daemons, and root-level access require full virtual machine control.",
  },
  {
    rule: "Managed App Infrastructure = Yes",
    effect: "PaaS +18, IaaS −4",
    reason: "Managed runtimes and automated deployments favour PaaS over raw VM management.",
  },
  {
    rule: "Ready-to-Use Software = Yes",
    effect: "SaaS +28, PaaS −6, IaaS −12",
    reason: "Turnkey ₹150/user/mo software removes custom engineering and server ops.",
  },
  {
    rule: "Data Must Stay On Campus = Yes",
    effect: "Private +28, Hybrid +22, Public −32",
    reason: "Local residency mandates prevent storing sensitive data solely in multi-tenant public cloud.",
  },
  {
    rule: "Small Team (≤ 2 Engineers)",
    effect: "SaaS +14, PaaS +10, IaaS −12",
    reason: "Reduces operational burden by offloading patching, backups, and cluster management.",
  },
  {
    rule: "Legacy System Integration",
    effect: "Hybrid +28, IaaS +14, SaaS −14",
    reason: "Bridges on-premise databases/mainframes cleanly with modern cloud frontends.",
  },
  {
    rule: "Shared Sector Consortium",
    effect: "Community +42",
    reason: "Multiple peer institutions share governance, compliance, and infrastructure pool savings.",
  },
  {
    rule: "High Traffic Variability (4–5/5)",
    effect: "Public elasticity boosted, Private penalized",
    reason: "Spiky workloads save heavily via pay-per-use elastic auto-scaling over fixed servers.",
  },
];

const ENDPOINTS = [
  {
    method: "POST",
    path: "/api/estimate",
    desc: "Evaluates a workload (including 24 hourly traffic values, OS control, and campus residency flags) and returns recommendations, itemized costs, and scaling telemetry.",
  },
  {
    method: "POST",
    path: "/api/simulate",
    desc: "Runs the 24-hour fixed vs. elastic auto-scaling simulator returning hourly capacity, utilization %, SLA breaches, and savings.",
  },
  {
    method: "GET / POST",
    path: "/api/scenarios",
    desc: "Lists or persists workload scenarios in Neon PostgreSQL.",
  },
  {
    method: "GET / PATCH / DELETE",
    path: "/api/scenarios/:id",
    desc: "Retrieves, updates name/description/tags, or deletes a scenario by UUID.",
  },
  {
    method: "GET",
    path: "/api/health",
    desc: "Returns API status and live Neon PostgreSQL schema diagnostics.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        title="How CloudWise Works"
        description="Complete documentation of cloud service models, deployment architectures, cost & elastic scaling math, and transparent recommendation rules."
      />

      {/* 1. Service Models: IaaS, PaaS, SaaS */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-base font-bold text-navy-900">
          <Cpu className="h-4.5 w-4.5 text-purple-700" />
          1. Cloud Service Models (IaaS, PaaS, SaaS)
        </h3>
        <div className="grid gap-4 md:grid-cols-3">
          {Object.values(SERVICE_MODEL_INFO).map((model) => (
            <Card key={model.key}>
              <CardContent className="space-y-2.5 p-5">
                <div className="flex items-center justify-between">
                  <Badge variant="purple">{model.key}</Badge>
                </div>
                <h4 className="text-base font-bold text-navy-900">{model.name}</h4>
                <p className="text-xs leading-relaxed text-ink-muted">{model.bestFor}</p>
                <p className="text-[11px] text-ink-muted">
                  <strong className="text-navy-900">Examples:</strong> {model.examples}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* 2. Deployment Models */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-base font-bold text-navy-900">
          <Cloud className="h-4.5 w-4.5 text-indigo-700" />
          2. Cloud Deployment Models
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Object.values(DEPLOYMENT_MODEL_INFO).map((dep) => (
            <Card key={dep.key}>
              <CardContent className="space-y-2 p-5">
                <Badge variant="navy">{dep.key} Cloud</Badge>
                <p className="text-xs leading-relaxed text-ink-muted">{dep.bestFor}</p>
                <p className="text-[11px] text-ink-muted">
                  <strong className="text-navy-900">Examples:</strong> {dep.examples}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* 3 & 4. Cost & Scaling Methodology */}
      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="3. ABES Cloud Rate Card & Formulas (INR)"
            description="Billing period: 30 days = 720 hours. Zero double-charging."
          />
          <CardContent className="space-y-2.5 text-xs">
            <div className="rounded-xl border border-border bg-surface/60 p-3.5">
              <div className="flex items-center gap-2 font-bold text-navy-900">
                <Calculator className="h-4 w-4 text-purple-700" /> Compute &amp; Subscription Formulas
              </div>
              <code className="mt-2 block whitespace-pre-wrap rounded-lg bg-navy-950 p-3 text-[11px] leading-relaxed text-purple-100">
{`IaaS Small/Med/Large: ₹4 / ₹8 / ₹16 per hr (100 / 200 / 400 RPS)
On-Demand IaaS = instances × hourlyPrice × 720
Reserved IaaS  = instances × hourlyPrice × 720 × 0.60  (40% off)
PaaS           = instances × ₹${ABES_RATE_CARD.paas.hourlyPrice} × 720  (150 RPS/inst)
SaaS           = users × ₹${ABES_RATE_CARD.saas.pricePerUserMonth}/month  (per-user, unlimited)`}
              </code>
            </div>
            <div className="rounded-xl border border-border bg-surface/60 p-3.5">
              <strong className="text-navy-900">Storage, Transfer &amp; On-Premise</strong>
              <code className="mt-2 block whitespace-pre-wrap rounded-lg bg-navy-950 p-3 text-[11px] leading-relaxed text-purple-100">
{`Storage        = storageGB × ₹${ABES_RATE_CARD.storagePerGbMonth}/GB/month
Data Transfer  = transferGB × ₹${ABES_RATE_CARD.dataTransferPerGb}/GB
On-Prem Amort. = ₹2,40,000 / 36 months = ₹6,666.67/mo per server
On-Prem Total  = Amortisation + ₹3,000/mo upkeep`}
              </code>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="4. Elastic Scaling Algorithm (1-Hour Delay)"
            description="Target utilization: 70% · Min instances: 1 · Scale-up lag: 1 hour."
          />
          <CardContent className="space-y-3 text-xs text-ink-muted">
            <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface/60 p-3.5">
              <Activity className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
              <p>
                Required instances per hour follow <strong className="text-navy-900">ceil(RPS / (capacity × 0.70))</strong> with a floor of 1 instance.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface/60 p-3.5">
              <code className="block whitespace-pre-wrap rounded-lg bg-navy-950 p-3 text-[11px] leading-relaxed text-purple-100">
{`if required[t] > available[t]:
  schedule scale-up for hour (t + 1)  // NEVER instant!
if traffic[t] > available[t] × capacity:
  record SLA Breach at hour t
Fixed provisioning = max(required[0..23]) for all 24h`}
              </code>
            </div>
            <p className="leading-relaxed">
              Because newly requested instances arrive in hour <code>t + 1</code>, sudden spikes that push traffic past raw available capacity cause a realistic 1-hour SLA breach until the new capacity comes online.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 5. Recommendation Rules */}
      <Card>
        <CardHeader
          title="5. Recommendation Rules & Weights"
          description="Deterministic, auditable scoring rules — zero hidden black-box guesses."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-surface text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                <th className="px-6 py-3">Condition / Input Rule</th>
                <th className="px-4 py-3">Score Impact</th>
                <th className="px-6 py-3">Architectural Reasoning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {RECOMMENDATION_RULES.map((r) => (
                <tr key={r.rule} className="hover:bg-surface/40">
                  <td className="px-6 py-3 font-bold text-navy-900">{r.rule}</td>
                  <td className="px-4 py-3">
                    <Badge variant="purple">{r.effect}</Badge>
                  </td>
                  <td className="px-6 py-3 text-ink-muted">{r.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* REST API Reference */}
      <Card>
        <CardHeader
          title="REST API Endpoints"
          description="Built into Next.js App Router for external integration and live demos."
        />
        <CardContent className="space-y-3">
          {ENDPOINTS.map((ep) => (
            <div
              key={ep.path}
              className="flex flex-col gap-1.5 rounded-xl border border-border bg-surface/50 p-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="solidNavy">{ep.method}</Badge>
                <code className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
                  <Code2 className="h-3.5 w-3.5 text-purple-600" />
                  {ep.path}
                </code>
              </div>
              <p className="text-xs text-ink-muted sm:max-w-md sm:text-right">
                {ep.desc}
              </p>
            </div>
          ))}
          <div className="flex items-center gap-2 pt-1 text-[11px] text-ink-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            All endpoints validate input bounds strictly on the server via <code>workloadSchema.js</code>.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
