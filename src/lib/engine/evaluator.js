import { normalizeWorkload } from "../validation/workloadSchema.js";
import { evaluateRecommendations } from "./advisorEngine.js";
import { calculateCosts } from "./costEngine.js";
import { simulateScaling } from "./scalingEngine.js";
import {
  computeBreakEvenAnalysis,
  computeMixedInstanceStrategy,
} from "./analyticsEngine.js";

/**
 * Unified orchestration pipeline used by REST API routes, unit tests, and UI.
 * Pure JavaScript — zero React dependencies.
 */
export function evaluateWorkload(rawInput, pricingOverrides = {}) {
  const workload = normalizeWorkload(rawInput);
  const advisor = evaluateRecommendations(workload);
  const costs = calculateCosts(workload, pricingOverrides);
  const scaling = simulateScaling(workload, pricingOverrides);
  const breakEven = computeBreakEvenAnalysis(costs);
  const mixedStrategy = computeMixedInstanceStrategy(scaling);

  return {
    generatedAt: new Date().toISOString(),
    workload,
    advisor,
    costs,
    scaling,
    analysis: {
      breakEven,
      mixedStrategy,
    },
  };
}
