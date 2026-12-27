import {
  DEFAULT_HOURLY_TRAFFIC,
  DEFAULT_WORKLOAD,
  PATTERN_MAP,
  REGION_MAP,
  COMPLIANCE_LEVELS,
} from "../engine/constants.js";

const VALID_COMPLIANCE = new Set(COMPLIANCE_LEVELS.map((c) => c.id));
const VALID_VM_TIERS = new Set(["auto", "small", "medium", "large"]);
const VALID_WORKLOAD_TYPES = new Set([
  "web-app",
  "saas-product",
  "internal-tool",
  "data-analytics",
  "enterprise-erp",
]);
const VALID_INDUSTRIES = new Set([
  "technology",
  "retail",
  "finance",
  "healthcare",
  "research",
  "government",
  "enterprise",
]);

function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

/**
 * Normalizes any partial workload payload into a safe, deterministic structure.
 * Note: Allows storageGb = 0 and bandwidthGb = 0 explicitly per ABES rate card tests.
 */
export function normalizeWorkload(input = {}) {
  const merged = { ...DEFAULT_WORKLOAD, ...input };

  const minInstances = Math.round(clampNumber(merged.minInstances, 1, 100, 1));
  const maxInstances = Math.round(
    clampNumber(merged.maxInstances, minInstances, 500, Math.max(minInstances, 40))
  );
  const scaleDownThreshold = Math.round(clampNumber(merged.scaleDownThreshold, 10, 65, 35));
  const scaleUpThreshold = Math.round(
    clampNumber(merged.scaleUpThreshold, Math.max(scaleDownThreshold + 5, 40), 95, 70)
  );

  const pattern = PATTERN_MAP[merged.trafficPattern] || PATTERN_MAP["ecommerce-peak"];
  const peakHint = Math.max(
    1,
    Math.round(clampNumber(merged.concurrentPeakUsers, 1, 500000, DEFAULT_WORKLOAD.concurrentPeakUsers))
  );

  let hourlyTraffic;
  if (Array.isArray(merged.hourlyTraffic) && merged.hourlyTraffic.length === 24) {
    hourlyTraffic = merged.hourlyTraffic.map((val, idx) =>
      Math.max(0, Math.round(clampNumber(val, 0, 500000, DEFAULT_HOURLY_TRAFFIC[idx] ?? 0)))
    );
  } else {
    hourlyTraffic = pattern.multipliers.map((m) => Math.max(0, Math.round(m * peakHint)));
  }

  const computedPeak = Math.max(0, ...hourlyTraffic);

  return {
    name: String(merged.name || DEFAULT_WORKLOAD.name).trim().slice(0, 100) || DEFAULT_WORKLOAD.name,
    industry: VALID_INDUSTRIES.has(merged.industry) ? merged.industry : DEFAULT_WORKLOAD.industry,
    workloadType: VALID_WORKLOAD_TYPES.has(merged.workloadType)
      ? merged.workloadType
      : DEFAULT_WORKLOAD.workloadType,
    users: Math.round(clampNumber(merged.users, 1, 500000, DEFAULT_WORKLOAD.users)),
    concurrentPeakUsers: computedPeak,
    computeVcpu: Math.round(clampNumber(merged.computeVcpu, 1, 512, DEFAULT_WORKLOAD.computeVcpu)),
    memoryGb: Math.round(clampNumber(merged.memoryGb, 1, 2048, DEFAULT_WORKLOAD.memoryGb)),
    // Explicitly allow 0 GB storage and 0 GB transfer out
    storageGb: Math.max(0, Math.round(clampNumber(merged.storageGb, 0, 500000, DEFAULT_WORKLOAD.storageGb))),
    bandwidthGb: Math.max(0, Math.round(clampNumber(merged.bandwidthGb, 0, 500000, DEFAULT_WORKLOAD.bandwidthGb))),
    monthlyBudget: Math.round(clampNumber(merged.monthlyBudget, 0, 10000000, DEFAULT_WORKLOAD.monthlyBudget)),
    teamSize: Math.round(clampNumber(merged.teamSize, 1, 200, DEFAULT_WORKLOAD.teamSize)),
    controlNeed: Math.round(clampNumber(merged.controlNeed, 1, 5, DEFAULT_WORKLOAD.controlNeed)),
    customizationNeed: Math.round(clampNumber(merged.customizationNeed, 1, 5, DEFAULT_WORKLOAD.customizationNeed)),
    timeToMarket: Math.round(clampNumber(merged.timeToMarket, 1, 5, DEFAULT_WORKLOAD.timeToMarket)),
    trafficVariability: Math.round(clampNumber(merged.trafficVariability, 1, 5, DEFAULT_WORKLOAD.trafficVariability)),
    complianceLevel: VALID_COMPLIANCE.has(merged.complianceLevel)
      ? merged.complianceLevel
      : DEFAULT_WORKLOAD.complianceLevel,
    osControlRequired: Boolean(merged.osControlRequired),
    dataOnCampus: Boolean(merged.dataOnCampus),
    managedPreferred: Boolean(merged.managedPreferred),
    readyToUsePreferred: Boolean(merged.readyToUsePreferred),
    hasLegacySystems: Boolean(merged.hasLegacySystems),
    sharedConsortium: Boolean(merged.sharedConsortium),
    region: REGION_MAP[merged.region] ? merged.region : DEFAULT_WORKLOAD.region,
    vmTier: VALID_VM_TIERS.has(merged.vmTier) ? merged.vmTier : "auto",
    trafficPattern: PATTERN_MAP[merged.trafficPattern] ? merged.trafficPattern : DEFAULT_WORKLOAD.trafficPattern,
    hourlyTraffic,
    scaleUpThreshold,
    scaleDownThreshold,
    minInstances,
    maxInstances,
    fixedHeadroomPct: Math.round(clampNumber(merged.fixedHeadroomPct, 0, 80, 0)),
    availabilityTarget: ["99.0", "99.9", "99.95", "99.99"].includes(String(merged.availabilityTarget))
      ? String(merged.availabilityTarget)
      : "99.9",
  };
}

/**
 * Strict validator for API calls and unit tests.
 * Rejects invalid negative values, malformed hourlyTraffic arrays, or non-numeric fields.
 */
export function validateWorkloadPayload(payload) {
  const errors = [];
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { valid: false, errors: ["Request body must be a JSON object."], data: null };
  }

  const numericChecks = [
    ["users", 1, 500000],
    ["computeVcpu", 1, 512],
    ["memoryGb", 1, 2048],
    ["storageGb", 0, 500000],
    ["bandwidthGb", 0, 500000],
    ["monthlyBudget", 0, 10000000],
    ["teamSize", 1, 200],
  ];

  for (const [field, min, max] of numericChecks) {
    if (payload[field] !== undefined) {
      const val = Number(payload[field]);
      if (!Number.isFinite(val) || val < min || val > max) {
        errors.push(`${field} must be a number between ${min} and ${max}.`);
      }
    }
  }

  if (payload.hourlyTraffic !== undefined) {
    if (!Array.isArray(payload.hourlyTraffic) || payload.hourlyTraffic.length !== 24) {
      errors.push("hourlyTraffic must be an array of exactly 24 numeric RPS values.");
    } else {
      const hasInvalid = payload.hourlyTraffic.some((v) => {
        const n = Number(v);
        return !Number.isFinite(n) || n < 0 || n > 500000;
      });
      if (hasInvalid) {
        errors.push("Every hourlyTraffic value must be a finite number between 0 and 500000 RPS.");
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    data: errors.length === 0 ? normalizeWorkload(payload) : null,
  };
}
