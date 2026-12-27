"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Columns3,
  ExternalLink,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { useCloudWise } from "@/components/providers/CloudWiseProvider";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { EmptyState, LoadingState } from "@/components/ui/StateViews";
import {
  DbConnectionNotice,
  SaveScenarioModal,
} from "@/components/scenarios/SaveScenarioModal";
import {
  EditScenarioModal,
  ScenarioDetailsModal,
} from "@/components/scenarios/ScenarioModals";
import { buildSampleScenarios } from "@/lib/data/sampleScenarios";
import { formatCurrency, formatDate, formatPercent } from "@/lib/utils/format";

export default function ScenariosPage() {
  const router = useRouter();
  const { workload, setWorkload, pricingConfig, dbHealth, currency, convertAmount } =
    useCloudWise();

  const [dbScenarios, setDbScenarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [modelFilter, setModelFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);

  const [saveOpen, setSaveOpen] = useState(false);
  const [detailsScenario, setDetailsScenario] = useState(null);
  const [editScenario, setEditScenario] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const usingSampleData = !dbHealth.configured || (!loading && dbHealth.connected && dbScenarios.length === 0);

  const sampleScenarios = useMemo(
    () => buildSampleScenarios(pricingConfig),
    [pricingConfig]
  );

  const loadScenarios = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/scenarios", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to fetch scenarios.");
        setDbScenarios([]);
      } else {
        setDbScenarios(Array.isArray(data.scenarios) ? data.scenarios : []);
      }
    } catch {
      setError("Network error while loading scenarios.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadScenarios();
  }, [loadScenarios]);

  const displayedScenarios = useMemo(() => {
    const source = usingSampleData ? sampleScenarios : dbScenarios;
    const q = search.trim().toLowerCase();
    return source.filter((s) => {
      if (modelFilter && s.recommendedServiceModel !== modelFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.description || "").toLowerCase().includes(q) ||
        (s.industry || "").toLowerCase().includes(q) ||
        (s.recommendedDeploymentModel || "").toLowerCase().includes(q)
      );
    });
  }, [usingSampleData, sampleScenarios, dbScenarios, search, modelFilter]);

  function toggleSelect(id) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  }

  function handleCompareSelected() {
    if (selectedIds.length === 2) {
      router.push(`/compare?ids=${encodeURIComponent(selectedIds.join(","))}`);
    } else {
      router.push("/compare");
    }
  }

  async function handleDelete(scenario) {
    if (scenario.isSample) {
      setError("Sample preview rows are read-only. Connect Neon PostgreSQL to save and delete real scenarios.");
      return;
    }
    if (!window.confirm(`Delete scenario "${scenario.name}" permanently?`)) return;
    setDeletingId(scenario.id);
    try {
      const res = await fetch(`/api/scenarios/${scenario.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Delete failed.");
      } else {
        setDbScenarios((prev) => prev.filter((s) => s.id !== scenario.id));
        setSelectedIds((prev) => prev.filter((id) => id !== scenario.id));
      }
    } catch {
      setError("Network error while deleting scenario.");
    } finally {
      setDeletingId(null);
    }
  }

  function handleLoadIntoAdvisor(scenario) {
    setWorkload(scenario.workloadInput);
    setDetailsScenario(null);
    router.push("/advisor");
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Saved Scenarios"
        description="Search, inspect, edit, delete, and compare workload evaluations side by side."
        action={
          <>
            <Button
              variant={selectedIds.length === 2 ? "purple" : "secondary"}
              size="sm"
              onClick={handleCompareSelected}
            >
              <Columns3 className="h-4 w-4" />
              {selectedIds.length === 2
                ? "Compare Selected (2)"
                : "Compare Scenarios"}
            </Button>
            <Button
              variant="gradient"
              size="sm"
              onClick={() => setSaveOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Save Current Workload
            </Button>
          </>
        }
      />

      <DbConnectionNotice compact />

      {usingSampleData && (
        <Alert variant="warning" title="Showing Sample Demonstration Data (Read-Only)">
          These four rows are computed by the real CloudWise engines from built-in templates so you can test search, details, and side-by-side comparison.{" "}
          {!dbHealth.configured
            ? "Connect Neon PostgreSQL in Settings to save your own scenarios."
            : "Save your first scenario to replace this preview with your own data."}
        </Alert>
      )}

      {error && <Alert variant="error" title="Notice">{error}</Alert>}

      {/* Search & Filter Toolbar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scenarios by name, deployment, industry, or notes..."
              className="w-full rounded-xl border border-border bg-surface/60 py-2 pl-9 pr-3 text-sm text-navy-900 placeholder:text-slate-400 focus:border-purple-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>
          <select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            className="rounded-xl border border-border bg-white px-3 py-2 text-sm text-navy-900 focus:border-purple-500 focus:outline-none"
          >
            <option value="">All Service Models</option>
            <option value="IaaS">IaaS</option>
            <option value="PaaS">PaaS</option>
            <option value="SaaS">SaaS</option>
          </select>
          <Button variant="secondary" size="sm" onClick={loadScenarios}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </CardContent>
      </Card>

      {/* Scenario Table */}
      {loading ? (
        <LoadingState label="Loading scenarios..." />
      ) : displayedScenarios.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching scenarios"
          description="Try clearing your search query or switching the service model filter."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch("");
                setModelFilter("");
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-surface/80 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3.5 text-center w-10">Cmp</th>
                  <th className="px-4 py-3.5">Scenario Name</th>
                  <th className="px-4 py-3.5">Service</th>
                  <th className="px-4 py-3.5">Deployment</th>
                  <th className="px-4 py-3.5 text-right">Est. Monthly</th>
                  <th className="px-4 py-3.5 text-right">Elastic Savings</th>
                  <th className="px-4 py-3.5">Updated</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {displayedScenarios.map((scenario) => {
                  const checked = selectedIds.includes(scenario.id);
                  return (
                    <tr
                      key={scenario.id}
                      className={`transition-colors ${
                        checked ? "bg-purple-50/50" : "hover:bg-surface/50"
                      }`}
                    >
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelect(scenario.id)}
                          aria-label={`Select ${scenario.name} for comparison`}
                          className="h-4 w-4 cursor-pointer rounded accent-purple-700"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-navy-900">
                            {scenario.name}
                          </span>
                          {scenario.isSample && (
                            <Badge variant="amber">Sample</Badge>
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-1 max-w-xs text-[11px] text-ink-muted">
                          {scenario.description || `${scenario.workloadInput?.users?.toLocaleString() ?? 0} users · ${scenario.region}`}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="purple">
                          {scenario.recommendedServiceModel}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="navy">
                          {scenario.recommendedDeploymentModel}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm font-bold text-navy-900">
                        {formatCurrency(
                          convertAmount(scenario.estimatedMonthlyCost),
                          currency,
                          { decimals: 0 }
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-emerald-700">
                        {formatPercent(scenario.savingsPct)}
                      </td>
                      <td className="px-4 py-3.5 text-ink-muted">
                        {formatDate(scenario.updatedAt || scenario.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {!scenario.isSample && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/scenarios/${scenario.id}`)}
                              title="Open Shareable Scenario Page"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDetailsScenario(scenario)}
                            title="View Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span className="hidden xl:inline">Details</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditScenario(scenario)}
                            disabled={scenario.isSample}
                            title={scenario.isSample ? "Sample rows are read-only" : "Edit Scenario"}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            disabled={scenario.isSample || deletingId === scenario.id}
                            onClick={() => handleDelete(scenario)}
                            title={scenario.isSample ? "Sample rows are read-only" : "Delete Scenario"}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface/50 px-5 py-3 text-[11px] text-ink-muted">
            <span>
              Showing <strong>{displayedScenarios.length}</strong> scenario(s)
              {usingSampleData ? " (sample preview)" : " from Neon PostgreSQL"}.
            </span>
            <span>
              Tip: Check any 2 rows and click <strong>Compare Selected</strong>.
            </span>
          </div>
        </Card>
      )}

      <SaveScenarioModal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        workload={workload}
        onSaved={(created) => {
          setDbScenarios((prev) => [created, ...prev]);
        }}
      />

      <ScenarioDetailsModal
        scenario={detailsScenario}
        onClose={() => setDetailsScenario(null)}
        onLoadAdvisor={handleLoadIntoAdvisor}
        currency={currency}
        convertAmount={convertAmount}
      />

      <EditScenarioModal
        scenario={editScenario}
        onClose={() => setEditScenario(null)}
        onSaved={(updated) => {
          setDbScenarios((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item))
          );
        }}
      />
    </div>
  );
}
