"use client";

import { useState } from "react";
import { CheckCircle2, Cloud, Database, RefreshCw, RotateCcw, Save } from "lucide-react";
import { useCloudWise } from "@/components/providers/CloudWiseProvider";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { SelectField, TextField } from "@/components/ui/FormFields";
import { CURRENCY_META, DEFAULT_PRICING_CONFIG } from "@/lib/engine/constants";

export default function SettingsPage() {
  const {
    pricingConfig,
    setPricingConfig,
    dbHealth,
    refreshHealth,
  } = useCloudWise();

  const [draft, setDraft] = useState(pricingConfig);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState(null);

  function updateField(key, value) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  async function handleCheckHealth() {
    setChecking(true);
    await refreshHealth();
    setChecking(false);
  }

  async function handleSave() {
    setSaving(true);
    setFeedback(null);
    setPricingConfig(draft);

    if (!dbHealth.configured) {
      setFeedback({
        variant: "info",
        title: "Applied for current session",
        text: "DATABASE_URL is not configured yet, so updated rates apply in memory immediately. Connect Neon PostgreSQL to persist globally.",
      });
      setSaving(false);
      return;
    }

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          variant: "error",
          title: "Save failed",
          text: data.error || "Unable to save settings to Neon PostgreSQL.",
        });
      } else {
        setPricingConfig(data.config);
        setDraft(data.config);
        setFeedback({
          variant: "success",
          title: "Settings persisted to Neon PostgreSQL",
          text: "Your custom pricing rates and display currency are saved.",
        });
      }
    } catch {
      setFeedback({
        variant: "error",
        title: "Network error",
        text: "Could not reach /api/settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setDraft(DEFAULT_PRICING_CONFIG);
    setPricingConfig(DEFAULT_PRICING_CONFIG);
    setFeedback({
      variant: "info",
      title: "Defaults restored",
      text: "Click Save Settings to persist defaults to PostgreSQL.",
    });
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Settings & Project Info"
        description="Configure pricing assumptions, display currency, Neon PostgreSQL diagnostics, and view application metadata."
        action={
          <>
            <Button variant="secondary" size="sm" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Defaults
            </Button>
            <Button variant="gradient" size="sm" onClick={handleSave} disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Settings"}
            </Button>
          </>
        }
      />

      {feedback && (
        <Alert variant={feedback.variant} title={feedback.title}>
          {feedback.text}
        </Alert>
      )}

      {/* Database Diagnostics */}
      <Card>
        <CardHeader
          title="Neon PostgreSQL Status"
          description="Live connectivity check via GET /api/health."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCheckHealth}
              disabled={checking}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
              Test Connection
            </Button>
          }
        />
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-100 text-navy-900">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-navy-900">PostgreSQL Database</span>
                {dbHealth.connected && dbHealth.schemaReady ? (
                  <Badge variant="emerald">
                    <CheckCircle2 className="h-3 w-3" /> Connected &amp; Ready
                  </Badge>
                ) : dbHealth.configured ? (
                  <Badge variant="amber">Needs Schema / Attention</Badge>
                ) : (
                  <Badge variant="neutral">Not Configured</Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">{dbHealth.message}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-4 text-xs">
            <p className="font-bold text-navy-900">Setup Steps</p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-ink-muted">
              <li>Create a free PostgreSQL database at <strong className="text-navy-900">neon.tech</strong> and copy the pooled connection string.</li>
              <li>Copy <code>.env.example</code> to <code>.env.local</code> and paste <code>DATABASE_URL</code>.</li>
              <li>Run <code>npm run db:init</code> to create <code>scenarios</code> and <code>app_settings</code> tables.</li>
              <li>Restart the server and click <strong>Test Connection</strong>.</li>
            </ol>
          </div>
        </CardContent>
      </Card>

      {/* Pricing & Currency */}
      <Card>
        <CardHeader
          title="Currency & Cloud Pricing Rates"
          description="Custom rates immediately recalculate all cost comparisons and scaling simulations."
        />
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SelectField
            label="Display Currency"
            value={draft.currency}
            onChange={(val) => updateField("currency", val)}
            options={Object.entries(CURRENCY_META).map(([code, meta]) => ({
              value: code,
              label: `${meta.symbol} — ${meta.label}`,
            }))}
          />
          <TextField
            label="IaaS Small VM (₹ / hr · 100 RPS)"
            type="number"
            step="1"
            value={draft.iaasSmallHourly}
            onChange={(val) => updateField("iaasSmallHourly", Number(val))}
          />
          <TextField
            label="IaaS Medium VM (₹ / hr · 200 RPS)"
            type="number"
            step="1"
            value={draft.iaasMediumHourly}
            onChange={(val) => updateField("iaasMediumHourly", Number(val))}
          />
          <TextField
            label="IaaS Large VM (₹ / hr · 400 RPS)"
            type="number"
            step="1"
            value={draft.iaasLargeHourly}
            onChange={(val) => updateField("iaasLargeHourly", Number(val))}
          />
          <TextField
            label="PaaS Instance (₹ / hr · 150 RPS)"
            type="number"
            step="1"
            value={draft.paasHourly}
            onChange={(val) => updateField("paasHourly", Number(val))}
          />
          <TextField
            label="SaaS Subscription (₹ / user / mo)"
            type="number"
            step="5"
            value={draft.saasPerUserMonth}
            onChange={(val) => updateField("saasPerUserMonth", Number(val))}
          />
          <TextField
            label="Storage Rate (₹ / GB / mo)"
            type="number"
            step="0.5"
            value={draft.storagePerGbMonth}
            onChange={(val) => updateField("storagePerGbMonth", Number(val))}
          />
          <TextField
            label="Data Transfer Out (₹ / GB)"
            type="number"
            step="0.5"
            value={draft.dataTransferPerGb}
            onChange={(val) => updateField("dataTransferPerGb", Number(val))}
          />
          <TextField
            label="On-Premise Hardware (₹ one-time)"
            type="number"
            step="1000"
            value={draft.onPremHardwareCost}
            onChange={(val) => updateField("onPremHardwareCost", Number(val))}
          />
        </CardContent>
      </Card>

      {/* Project Information */}
      <Card>
        <CardHeader
          title="Project Information"
          description="Metadata and architecture summary for Cloud Hackathon 2026."
        />
        <CardContent className="grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="flex items-center gap-2 font-bold text-navy-900">
              <Cloud className="h-4 w-4 text-purple-600" /> Application
            </div>
            <p className="mt-1.5 text-sm font-extrabold text-navy-900">CloudWise v1.0</p>
            <p className="text-ink-muted">Cloud Service Model &amp; Cost Advisor</p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="font-bold text-navy-900">Event &amp; Track</p>
            <p className="mt-1.5 text-sm font-extrabold text-indigo-700">Hackathon 2026</p>
            <p className="text-ink-muted">Problem Statement 2</p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="font-bold text-navy-900">Frontend Stack</p>
            <p className="mt-1.5 font-semibold text-navy-900">Next.js 15 · React 19</p>
            <p className="text-ink-muted">JavaScript · Tailwind v4 · Recharts</p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="font-bold text-navy-900">Backend &amp; Hosting</p>
            <p className="mt-1.5 font-semibold text-navy-900">Neon PostgreSQL</p>
            <p className="text-ink-muted">App Router APIs · Vercel Ready</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
