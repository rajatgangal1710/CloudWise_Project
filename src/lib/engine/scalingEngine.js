import {
  ABES_RATE_CARD,
  DAYS_PER_MONTH,
  HOURS_PER_MONTH,
  MIN_INSTANCES,
  SCALE_UP_DELAY_HOURS,
  TARGET_UTILIZATION,
} from "./constants.js";
import { calculateRequiredInstances, selectIaasVmTier } from "./costEngine.js";
import { formatHourLabel } from "../utils/format.js";

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Pure 24-Hour Elastic Scaling Simulator using the ABES Cloud Rate Card.
 *
 * Key algorithm rules:
 *   - Target utilization = 70% (required = ceil(hourlyRps / (capacity × 0.70)))
 *   - Minimum instances = 1
 *   - Scale-up delay = 1 hour (an instance requested during hour t becomes
 *     available at hour t + 1, NEVER immediately during hour t!)
 *   - Fixed provisioning = max(required across all 24h) held constant for 24h
 *   - SLA breach = hourly incoming traffic exceeds available raw capacity
 *     (hourlyRps > availableInstances × instanceCapacity).
 *   - Also tracks target-buffer shortfall (required > available) for clarity.
 */
export function simulateScaling(workload, pricingOverrides = {}) {
  const targetUtilization = pricingOverrides.targetUtilization ?? TARGET_UTILIZATION;
  const scaleUpDelayHours = pricingOverrides.scaleUpDelayHours ?? SCALE_UP_DELAY_HOURS;

  const hourlyTraffic =
    Array.isArray(workload.hourlyTraffic) && workload.hourlyTraffic.length === 24
      ? workload.hourlyTraffic.map((v) => Math.max(0, Number(v) || 0))
      : Array(24).fill(Math.max(0, Number(workload.concurrentPeakUsers) || 100));

  const peakRps = Math.max(0, ...hourlyTraffic);
  const minRps = hourlyTraffic.length ? Math.min(...hourlyTraffic) : 0;

  // Choose instance spec strictly from ABES Cloud rate card
  const tier = selectIaasVmTier(peakRps, workload.vmTier);
  const tierPriceMap = {
    small: pricingOverrides.iaasSmallHourly ?? ABES_RATE_CARD.iaas.small.hourlyPrice,
    medium: pricingOverrides.iaasMediumHourly ?? ABES_RATE_CARD.iaas.medium.hourlyPrice,
    large: pricingOverrides.iaasLargeHourly ?? ABES_RATE_CARD.iaas.large.hourlyPrice,
  };
  const instanceCapacity = tier.capacityRps;
  const instanceHourlyCost = tierPriceMap[tier.id] ?? tier.hourlyPrice;

  // Step 1: Required instances for every hour using Ceiling(RPS / (Capacity × 0.70))
  const requiredSeries = hourlyTraffic.map((rps) =>
    calculateRequiredInstances(rps, instanceCapacity, targetUtilization)
  );

  // Fixed provisioning covers peak required demand across all 24 hours
  const fixedInstances = Math.max(MIN_INSTANCES, ...requiredSeries);

  // Step 2: Elastic provisioning state machine with explicit 1-hour scale-up delay
  // Queue of scheduled arrivals: key = arrivalHour, value = requested capacity
  let currentAvailable = Math.max(MIN_INSTANCES, requiredSeries[0]);
  const scheduledScaleUps = new Map();

  let totalRequiredInstanceHours = 0;
  let totalFixedInstanceHours = 0;
  let totalElasticInstanceHours = 0;
  let totalFixedDailyCost = 0;
  let totalElasticDailyCost = 0;
  let overProvisionedFixedHours = 0;
  let overProvisionedElasticHours = 0;
  let fixedUtilSum = 0;
  let elasticUtilSum = 0;
  let slaBreaches = 0;
  let targetShortfallHours = 0;
  const slaBreachDetails = [];

  const hourly = hourlyTraffic.map((rps, hour) => {
    // Apply any scale-up request that finished its 1-hour provisioning delay
    if (scheduledScaleUps.has(hour)) {
      const arriving = scheduledScaleUps.get(hour);
      if (arriving > currentAvailable) {
        currentAvailable = arriving;
      }
      scheduledScaleUps.delete(hour);
    }

    const required = requiredSeries[hour];
    const available = Math.max(MIN_INSTANCES, currentAvailable);

    const rawCapacityAvailable = available * instanceCapacity;
    const rawCapacityFixed = fixedInstances * instanceCapacity;

    // Utilization (% of raw instance capacity actually consumed)
    const elasticUtilization = round2(rawCapacityAvailable > 0 ? (rps / rawCapacityAvailable) * 100 : 0);
    const fixedUtilization = round2(rawCapacityFixed > 0 ? (rps / rawCapacityFixed) * 100 : 0);

    // SLA Breach: demand actually exceeds available raw capacity
    const slaBreach = rps > rawCapacityAvailable;
    // Target buffer shortfall: required (at 70% target) exceeds available
    const targetShortfall = required > available;

    if (slaBreach) {
      slaBreaches += 1;
      slaBreachDetails.push({
        hour: formatHourLabel(hour),
        trafficRps: rps,
        required,
        available,
        availableCapacityRps: rawCapacityAvailable,
        deficitRps: round2(rps - rawCapacityAvailable),
        utilization: elasticUtilization,
      });
    }
    if (targetShortfall) {
      targetShortfallHours += 1;
    }

    // Decide scaling action for NEXT hour (hour + delay) — NEVER instantly in current hour!
    let scalingAction = "hold";
    if (required > available) {
      const arrivalHour = hour + scaleUpDelayHours;
      const existingPending = scheduledScaleUps.get(arrivalHour) ?? 0;
      if (required > existingPending) {
        scheduledScaleUps.set(arrivalHour, required);
      }
      scalingAction = `scale-up → ${required} (ready at ${formatHourLabel(arrivalHour % 24)})`;
    } else if (required < available) {
      // Scale down smoothly for the next hour, respecting minimum 1 instance
      const nextCount = Math.max(MIN_INSTANCES, required);
      currentAvailable = nextCount;
      scalingAction = `scale-down → ${nextCount}`;
    }

    const fixedHourCost = round2(fixedInstances * instanceHourlyCost);
    const elasticHourCost = round2(available * instanceHourlyCost);

    const wastedFixed = Math.max(0, fixedInstances - required);
    const wastedElastic = Math.max(0, available - required);

    totalRequiredInstanceHours += required;
    totalFixedInstanceHours += fixedInstances;
    totalElasticInstanceHours += available;
    totalFixedDailyCost += fixedHourCost;
    totalElasticDailyCost += elasticHourCost;
    overProvisionedFixedHours += wastedFixed;
    overProvisionedElasticHours += wastedElastic;
    fixedUtilSum += Math.min(100, fixedUtilization);
    elasticUtilSum += Math.min(100, elasticUtilization);

    return {
      hour,
      label: formatHourLabel(hour),
      traffic: rps,
      estimatedRps: rps,
      demand: required,
      required,
      available,
      elastic: available,
      fixed: fixedInstances,
      rawCapacityAvailable,
      elasticUtilization,
      fixedUtilization,
      wastedFixed,
      wastedElastic,
      fixedCost: fixedHourCost,
      elasticCost: elasticHourCost,
      slaBreach,
      underProvisioned: slaBreach,
      targetShortfall,
      scalingAction,
      scaleUpThreshold: Math.round(targetUtilization * 100),
      scaleDownThreshold: workload.scaleDownThreshold ?? 35,
    };
  });

  // Extrapolate 24-hour simulation to exact 30-day (720-hour) month
  const monthlyFixedCost = round2(totalFixedDailyCost * DAYS_PER_MONTH);
  const monthlyElasticCost = round2(totalElasticDailyCost * DAYS_PER_MONTH);
  const monthlySavings = round2(monthlyFixedCost - monthlyElasticCost);
  const savingsPct = monthlyFixedCost > 0 ? round2((monthlySavings / monthlyFixedCost) * 100) : 0;

  const overProvisioningWastePct =
    totalFixedInstanceHours > 0
      ? round2((overProvisionedFixedHours / totalFixedInstanceHours) * 100)
      : 0;
  const elasticWastePct =
    totalElasticInstanceHours > 0
      ? round2((overProvisionedElasticHours / totalElasticInstanceHours) * 100)
      : 0;

  const avgFixedUtilization = round2(fixedUtilSum / 24);
  const avgElasticUtilization = round2(elasticUtilSum / 24);
  const reservedFixedMonthly = round2(
    fixedInstances * instanceHourlyCost * HOURS_PER_MONTH * ABES_RATE_CARD.reservedMultiplier
  );

  const peakToTroughRatio = minRps > 0 ? round2(peakRps / minRps) : peakRps > 0 ? peakRps : 1;

  const recommendation =
    savingsPct >= 20 && slaBreaches <= 1
      ? "Elastic Auto-Scaling"
      : reservedFixedMonthly < monthlyElasticCost
        ? "Reserved Fixed IaaS (40% Off)"
        : "Elastic with Pre-Warming";

  const explanation =
    `Using ${tier.name} (${instanceCapacity} RPS @ ₹${instanceHourlyCost}/hr, 70% target utilization, 1-hour scale-up delay): ` +
    `Fixed holds ${fixedInstances} instance(s) (₹${monthlyFixedCost.toLocaleString("en-IN")}/mo) vs. Elastic averaging ${round2(totalElasticInstanceHours / 24)} instance(s) (₹${monthlyElasticCost.toLocaleString("en-IN")}/mo), ` +
    `saving ₹${monthlySavings.toLocaleString("en-IN")}/mo (${savingsPct}%). ` +
    `${slaBreaches === 0 ? "Zero SLA breaches detected." : `${slaBreaches} SLA breach hour(s) caused by the 1-hour provisioning delay during sudden spikes.`}`;

  return {
    patternName: workload.name || "Custom 24h Traffic",
    vmTier: tier,
    instanceSpec: `${tier.name} (${instanceCapacity} RPS @ ₹${instanceHourlyCost}/hr)`,
    instanceCapacityRps: instanceCapacity,
    instanceHourlyCost,
    targetUtilizationPct: Math.round(targetUtilization * 100),
    scaleUpDelayHours,
    fixedInstances,
    peakRps,
    minRps,
    peakDemandInstances: Math.max(...requiredSeries),
    minDemandInstances: Math.min(...requiredSeries),
    peakToTroughRatio,
    hourly,
    metrics: {
      dailyFixedCost: round2(totalFixedDailyCost),
      dailyElasticCost: round2(totalElasticDailyCost),
      dailySavings: round2(totalFixedDailyCost - totalElasticDailyCost),
      monthlyFixedCost,
      monthlyElasticCost,
      monthlySavings,
      reservedFixedMonthly,
      savingsPct,
      totalRequiredInstanceHours,
      totalFixedInstanceHours,
      totalElasticInstanceHours,
      overProvisionedFixedHours,
      overProvisionedElasticHours,
      overProvisioningWastePct,
      elasticWastePct,
      wastedFixedInstanceHours: overProvisionedFixedHours,
      wastedElasticInstanceHours: overProvisionedElasticHours,
      avgFixedUtilization,
      avgElasticUtilization,
      underProvisionedHours: slaBreaches,
      slaBreaches,
      slaBreachHours: slaBreaches,
      targetShortfallHours,
      slaCompliancePct: round2(((24 - slaBreaches) / 24) * 100),
      slaBreachDetails,
      efficiencyScore: Math.round(
        Math.min(99, Math.max(15, 100 - elasticWastePct * 0.6 - slaBreaches * 10))
      ),
    },
    recommendation,
    explanation,
  };
}
