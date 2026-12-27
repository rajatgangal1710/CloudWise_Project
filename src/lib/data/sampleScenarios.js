import { WORKLOAD_PRESETS } from "../engine/constants";
import { evaluateWorkload } from "../engine/evaluator";

/**
 * Clearly labeled read-only demonstration scenarios evaluated with the REAL
 * CloudWise calculation engines. Used ONLY when Neon PostgreSQL is not yet
 * configured or contains zero saved scenarios.
 */
export function buildSampleScenarios(pricingConfig = {}) {
  const specs = [
    {
      presetId: "college-erp",
      id: "sample-college-erp",
      description: "Sample demo: Campus ERP requiring OS-level control and on-campus data residency.",
      tags: ["sample", "campus", "erp"],
      createdAt: "2026-12-20T09:30:00Z",
    },
    {
      presetId: "food-delivery",
      id: "sample-food-delivery",
      description: "Sample demo: High-variability food delivery app with lunch & dinner surges.",
      tags: ["sample", "elastic", "spikes"],
      createdAt: "2026-12-21T14:15:00Z",
    },
    {
      presetId: "ecommerce",
      id: "sample-ecommerce",
      description: "Sample demo: Online retail storefront with evening peak shopping traffic.",
      tags: ["sample", "retail", "public"],
      createdAt: "2026-12-23T18:00:00Z",
    },
    {
      presetId: "educational-platform",
      id: "sample-edu-platform",
      description: "Sample demo: Shared LMS and streaming video portal across universities.",
      tags: ["sample", "education", "consortium"],
      createdAt: "2026-12-25T11:45:00Z",
    },
  ];

  return specs.map((spec) => {
    const preset = WORKLOAD_PRESETS.find((p) => p.id === spec.presetId);
    const evaluation = evaluateWorkload(preset.values, pricingConfig);
    const recommendedServiceModel = evaluation.advisor.recommendedServiceModel;
    const selectedCost =
      evaluation.costs.serviceModels.find((m) => m.model === recommendedServiceModel)?.total ??
      evaluation.costs.lowestServiceCost;

    return {
      id: spec.id,
      isSample: true,
      name: preset.values.name,
      description: spec.description,
      industry: evaluation.workload.industry,
      workloadType: evaluation.workload.workloadType,
      region: evaluation.workload.region,
      recommendedServiceModel,
      recommendedDeploymentModel: evaluation.advisor.recommendedDeploymentModel,
      estimatedMonthlyCost: selectedCost,
      elasticMonthlyCost: evaluation.scaling.metrics.monthlyElasticCost,
      fixedMonthlyCost: evaluation.scaling.metrics.monthlyFixedCost,
      savingsPct: evaluation.scaling.metrics.savingsPct,
      workloadInput: evaluation.workload,
      evaluationSnapshot: evaluation,
      tags: spec.tags,
      createdAt: spec.createdAt,
      updatedAt: spec.createdAt,
    };
  });
}
