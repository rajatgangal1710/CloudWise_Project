"use client";

import { useState, useEffect } from "react";
import { ArrowUpRight, Pencil, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/FormFields";
import { Alert } from "@/components/ui/Alert";
import { formatCurrency, formatDate, formatPercent } from "@/lib/utils/format";

export function ScenarioDetailsModal({
  scenario,
  onClose,
  onLoadAdvisor,
  currency,
  convertAmount,
}) {
  if (!scenario) return null;

  const w = scenario.workloadInput || {};
  const snap = scenario.evaluationSnapshot || {};
  const metrics = snap.scaling?.metrics || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/45 p-4 backdrop-blur-[2px]">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-border bg-white px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-base font-bold text-navy-900">
                {scenario.name}
              </h3>
              {scenario.isSample && <Badge variant="amber">Sample Preview</Badge>}
            </div>
            <p className="text-xs text-ink-muted">
              Saved {formatDate(scenario.createdAt)} · Region: {scenario.region}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted"
            aria-label="Close details"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {scenario.description && (
            <p className="text-sm text-ink-muted">{scenario.description}</p>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-surface p-3">
              <p className="text-[10px] font-semibold uppercase text-ink-muted">Service</p>
              <p className="mt-1 text-base font-bold text-purple-700">
                {scenario.recommendedServiceModel}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <p className="text-[10px] font-semibold uppercase text-ink-muted">Deployment</p>
              <p className="mt-1 text-base font-bold text-navy-900">
                {scenario.recommendedDeploymentModel}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <p className="text-[10px] font-semibold uppercase text-ink-muted">Est. Monthly</p>
              <p className="mt-1 text-base font-bold text-navy-900">
                {formatCurrency(convertAmount(scenario.estimatedMonthlyCost), currency, {
                  decimals: 0,
                })}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-3">
              <p className="text-[10px] font-semibold uppercase text-ink-muted">Elastic Savings</p>
              <p className="mt-1 text-base font-bold text-emerald-700">
                {formatPercent(scenario.savingsPct)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface/50 p-4 text-xs">
            <p className="mb-3 font-bold uppercase tracking-wider text-navy-900">
              Workload Parameters
            </p>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
              <div><span className="text-ink-muted">Users:</span> <strong>{w.users?.toLocaleString() ?? "—"}</strong></div>
              <div><span className="text-ink-muted">Type:</span> <strong>{w.workloadType ?? "—"}</strong></div>
              <div><span className="text-ink-muted">Compute:</span> <strong>{w.computeVcpu ?? "—"} vCPU</strong></div>
              <div><span className="text-ink-muted">Storage:</span> <strong>{w.storageGb ?? "—"} GB</strong></div>
              <div><span className="text-ink-muted">Data Out:</span> <strong>{w.bandwidthGb ?? "—"} GB</strong></div>
              <div><span className="text-ink-muted">Team:</span> <strong>{w.teamSize ?? "—"} devs</strong></div>
              <div><span className="text-ink-muted">OS Control:</span> <strong>{w.osControlRequired ? "Yes" : "No"}</strong></div>
              <div><span className="text-ink-muted">On Campus:</span> <strong>{w.dataOnCampus ? "Yes" : "No"}</strong></div>
              <div><span className="text-ink-muted">SLA Breaches:</span> <strong>{metrics.slaBreaches ?? 0} / 24h</strong></div>
            </div>
          </div>

          {snap.advisor?.summary && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 text-xs leading-relaxed text-navy-900">
              <strong className="block text-[11px] uppercase tracking-wider text-indigo-700">
                Advisor Rationale
              </strong>
              <p className="mt-1">{snap.advisor.summary}</p>
            </div>
          )}

          {scenario.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {scenario.tags.map((tag) => (
                <Badge key={tag} variant="neutral">{tag}</Badge>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="secondary" onClick={onClose}>Close</Button>
            <Button variant="gradient" onClick={() => onLoadAdvisor(scenario)}>
              <ArrowUpRight className="h-4 w-4" />
              Open in Advisor
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EditScenarioModal({ scenario, onClose, onSaved }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (scenario) {
      setName(scenario.name || "");
      setDescription(scenario.description || "");
      setTagsText(Array.isArray(scenario.tags) ? scenario.tags.join(", ") : "");
      setError("");
    }
  }, [scenario]);

  if (!scenario) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (scenario.isSample) {
      setError("Sample preview scenarios are read-only. Connect Neon PostgreSQL to save and edit real scenarios.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch(`/api/scenarios/${scenario.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim(), tags }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Update failed.");
        return;
      }
      onSaved(data.scenario);
      onClose();
    } catch {
      setError("Network error while updating scenario.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
              <Pencil className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy-900">Edit Scenario</h3>
              <p className="text-xs text-ink-muted">Update scenario name, notes, and tags</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && <Alert variant="error">{error}</Alert>}
          <TextField label="Scenario Name" value={name} onChange={setName} required />
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-navy-900">Description / Notes</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-navy-900 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>
          <TextField label="Tags (comma-separated)" value={tagsText} onChange={setTagsText} />
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="gradient" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
