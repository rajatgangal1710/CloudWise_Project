"use client";

import { useState } from "react";
import { BookmarkPlus, RotateCcw, Sparkles } from "lucide-react";
import { useCloudWise } from "@/components/providers/CloudWiseProvider";
import WorkloadForm from "@/components/advisor/WorkloadForm";
import RecommendationView from "@/components/advisor/RecommendationView";
import { SaveScenarioModal } from "@/components/scenarios/SaveScenarioModal";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";

export default function AdvisorPage() {
  const {
    workload,
    updateWorkload,
    setWorkload,
    resetWorkload,
    evaluation,
    currency,
    convertAmount,
  } = useCloudWise();

  const [saveOpen, setSaveOpen] = useState(false);
  const [apiFeedback, setApiFeedback] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzedResult, setAnalyzedResult] = useState(null);

  function validateLocally() {
    const errors = [];
    if (!workload.name?.trim()) errors.push("Workload name is required.");
    if (!Number.isFinite(Number(workload.users)) || Number(workload.users) < 1)
      errors.push("Number of users must be at least 1.");
    if (!Number.isFinite(Number(workload.storageGb)) || Number(workload.storageGb) < 0)
      errors.push("Storage requirement cannot be negative.");
    if (!Number.isFinite(Number(workload.bandwidthGb)) || Number(workload.bandwidthGb) < 0)
      errors.push("Data transfer out cannot be negative.");
    if (
      !Array.isArray(workload.hourlyTraffic) ||
      workload.hourlyTraffic.length !== 24 ||
      workload.hourlyTraffic.every((v) => Number(v) <= 0)
    ) {
      errors.push("Provide at least one positive value across the 24 hourly traffic inputs.");
    }
    return errors;
  }

  async function handleAnalyzeWorkload() {
    const errors = validateLocally();
    setValidationErrors(errors);
    if (errors.length > 0) {
      setApiFeedback({
        variant: "error",
        message: "Fix the highlighted workload inputs before analyzing.",
      });
      return;
    }

    setAnalyzing(true);
    setApiFeedback(null);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workload }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApiFeedback({
          variant: "error",
          message: data.error || "Analysis request failed.",
        });
        return;
      }
      setAnalyzedResult(data);
      setApiFeedback({
        variant: "success",
        message: `Analyzed "${data.workload.name}" via POST /api/estimate — Recommended ${data.advisor.recommendedServiceModel} on ${data.advisor.recommendedDeploymentModel} Cloud.`,
      });
    } catch {
      setApiFeedback({
        variant: "error",
        message: "Could not reach /api/estimate. Check that the server is running.",
      });
    } finally {
      setAnalyzing(false);
    }
  }

  function handleReset() {
    resetWorkload();
    setValidationErrors([]);
    setApiFeedback(null);
    setAnalyzedResult(null);
  }

  function handlePreset(values) {
    setWorkload(values);
    setValidationErrors([]);
    setAnalyzedResult(null);
    setApiFeedback({
      variant: "info",
      message: `Loaded "${values.name}" template. Review or edit any field, then click Analyze Workload.`,
    });
  }

  const activeEvaluation = analyzedResult || evaluation;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Workload Advisor"
        description="Choose a template or configure custom users, 24-hour traffic, OS control, and campus residency rules to generate explainable cloud recommendations."
        action={
          <>
            <Button variant="secondary" size="sm" onClick={handleReset}>
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            <Button
              variant="purple"
              size="sm"
              onClick={handleAnalyzeWorkload}
              disabled={analyzing}
            >
              <Sparkles className="h-4 w-4" />
              {analyzing ? "Analyzing..." : "Analyze Workload"}
            </Button>
            <Button
              variant="gradient"
              size="sm"
              onClick={() => setSaveOpen(true)}
            >
              <BookmarkPlus className="h-4 w-4" />
              Save Scenario
            </Button>
          </>
        }
      />

      {apiFeedback && (
        <Alert variant={apiFeedback.variant}>{apiFeedback.message}</Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <WorkloadForm
            workload={workload}
            onChange={(patch) => {
              updateWorkload(patch);
              setAnalyzedResult(null);
            }}
            onApplyPreset={handlePreset}
            onReset={handleReset}
            onAnalyze={handleAnalyzeWorkload}
            analyzing={analyzing}
            validationErrors={validationErrors}
          />
        </div>

        <div className="xl:col-span-7">
          <RecommendationView
            evaluation={activeEvaluation}
            currency={currency}
            convertAmount={convertAmount}
          />
        </div>
      </div>

      <SaveScenarioModal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        workload={workload}
      />
    </div>
  );
}
