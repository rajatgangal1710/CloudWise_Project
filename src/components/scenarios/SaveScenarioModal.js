"use client";

import { useState } from "react";
import Link from "next/link";
import { BookmarkPlus, CheckCircle2, Database, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/FormFields";
import { Alert } from "@/components/ui/Alert";
import { useCloudWise } from "@/components/providers/CloudWiseProvider";

export function SaveScenarioModal({ open, onClose, workload, onSaved }) {
  const { evaluation, dbHealth } = useCloudWise();
  const [name, setName] = useState(workload.name || "");
  const [description, setDescription] = useState("");
  const [tagsText, setTagsText] = useState(
    `${evaluation.advisor.recommendedServiceModel}, ${evaluation.advisor.recommendedDeploymentModel}`
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess(false);

    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || workload.name,
          description: description.trim(),
          tags,
          workload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save scenario.");
        return;
      }
      setSuccess(true);
      onSaved?.(data.scenario);
    } catch {
      setError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
              <BookmarkPlus className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy-900">Save Scenario</h3>
              <p className="text-xs text-ink-muted">
                Persist this workload &amp; evaluation to Neon PostgreSQL
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted"
            aria-label="Close modal"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {!dbHealth.configured && (
            <Alert
              variant="warning"
              title="Neon PostgreSQL not configured"
              action={
                <Link
                  href="/settings"
                  onClick={onClose}
                  className="text-xs font-bold underline"
                >
                  Open Settings
                </Link>
              }
            >
              Add <code>DATABASE_URL</code> in <code>.env.local</code> and run{" "}
              <code>npm run db:init</code> to enable saving scenarios.
            </Alert>
          )}

          {error && <Alert variant="error" title="Could not save">{error}</Alert>}

          {success ? (
            <div className="space-y-4 py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-bold text-navy-900">Scenario Saved!</p>
                <p className="mt-1 text-xs text-ink-muted">
                  Your snapshot is now stored in PostgreSQL and ready to compare.
                </p>
              </div>
              <div className="flex justify-center gap-2 pt-2">
                <Button variant="secondary" onClick={onClose}>
                  Close
                </Button>
                <Link
                  href="/scenarios"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
                >
                  <Database className="h-4 w-4" />
                  View Saved Scenarios
                </Link>
              </div>
            </div>
          ) : (
            <>
              <TextField
                label="Scenario Name"
                value={name}
                onChange={setName}
                placeholder="e.g., Peak Holiday E-Commerce v2"
                required
              />
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-navy-900">
                  Notes / Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Optional architecture assumptions or trade-offs to remember..."
                  className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm text-navy-900 placeholder:text-slate-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                />
              </div>
              <TextField
                label="Tags (comma-separated)"
                value={tagsText}
                onChange={setTagsText}
                placeholder="production, elastic, retail"
              />

              <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
                <Button variant="secondary" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="gradient"
                  disabled={saving || !dbHealth.configured}
                >
                  {saving ? "Saving..." : "Save to Database"}
                </Button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

export function DbConnectionNotice({ compact = false }) {
  const { dbHealth } = useCloudWise();
  if (dbHealth.connected && dbHealth.schemaReady) return null;

  return (
    <Alert
      variant={dbHealth.configured ? "warning" : "info"}
      title={
        dbHealth.configured
          ? "Database connection requires attention"
          : "Connect Neon PostgreSQL for persistent scenarios"
      }
      action={
        <Link
          href="/settings"
          className="inline-flex items-center rounded-lg border border-current/25 bg-white/80 px-3 py-1.5 text-xs font-semibold hover:bg-white"
        >
          Setup Guide
        </Link>
      }
    >
      {compact
        ? "All calculations and 24-hour simulations run live. Add DATABASE_URL in .env.local to save & compare scenarios in Postgres."
        : dbHealth.message}
    </Alert>
  );
}
