import {
  ABES_RATE_CARD,
  HOURS_PER_MONTH,
  MIN_INSTANCES,
  TARGET_UTILIZATION,
} from "./constants.js";

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Selects the ABES Cloud IaaS VM tier deterministically from peak RPS.
 * Small: ₹4/hr (100 RPS) | Medium: ₹8/hr (200 RPS) | Large: ₹16/hr (400 RPS)
 */
export function selectIaasVmTier(peakRps, requestedTier = "auto") {
  if (requestedTier && ABES_RATE_CARD.iaas[requestedTier]) {
    return ABES_RATE_CARD.iaas[requestedTier];
  }
  if (peakRps <= ABES_RATE_CARD.iaas.small.capacityRps * TARGET_UTILIZATION) {
    return ABES_RATE_CARD.iaas.small;
  }
  if (peakRps <= ABES_RATE_CARD.iaas.medium.capacityRps * TARGET_UTILIZATION) {
    return ABES_RATE_CARD.iaas.medium;
  }
  return ABES_RATE_CARD.iaas.large;
}

/**
 * Required instances formula:
 *   Ceiling(hourlyRequests / (instanceCapacity × 0.70)), minimum 1 instance.
 */
export function calculateRequiredInstances(rps, capacityRps, targetUtilization = TARGET_UTILIZATION) {
  const safeRps = Math.max(0, Number(rps) || 0);
  if (safeRps === 0) return MIN_INSTANCES;
  return Math.max(MIN_INSTANCES, Math.ceil(safeRps / (capacityRps * targetUtilization)));
}

/**
 * Pure, React-independent ABES Cloud Cost Calculator (INR).
 *
 * Billing period: 30 days = 720 hours.
 * Explicitly calculates 5 deployment/service expenditure options:
 *   1. On-demand IaaS
 *   2. Reserved IaaS (40% discount -> × 0.60)
 *   3. PaaS (₹6/hr, 150 RPS capacity)
 *   4. SaaS (₹150/user/month, unlimited capacity, NOT VM-based)
 *   5. On-premise (₹2,40,000 / 36 months amortisation + ₹3,000/month upkeep per 400 RPS server)
 *
 * No resource is double-charged. Zero storage and zero transfer yield exactly ₹0.
 */
export function calculateCosts(workload, pricingOverrides = {}) {
  const smallPrice = pricingOverrides.iaasSmallHourly ?? ABES_RATE_CARD.iaas.small.hourlyPrice;
  const mediumPrice = pricingOverrides.iaasMediumHourly ?? ABES_RATE_CARD.iaas.medium.hourlyPrice;
  const largePrice = pricingOverrides.iaasLargeHourly ?? ABES_RATE_CARD.iaas.large.hourlyPrice;
  const reservedMult = pricingOverrides.reservedMultiplier ?? ABES_RATE_CARD.reservedMultiplier;
  const paasPrice = pricingOverrides.paasHourly ?? ABES_RATE_CARD.paas.hourlyPrice;
  const saasSeatPrice = pricingOverrides.saasPerUserMonth ?? ABES_RATE_CARD.saas.pricePerUserMonth;
  const onPremHardware = pricingOverrides.onPremHardwareCost ?? ABES_RATE_CARD.onPremise.hardwareCost;
  const onPremUpkeep = pricingOverrides.onPremUpkeepMonthly ?? ABES_RATE_CARD.onPremise.monthlyUpkeep;
  const onPremMonths =
    pricingOverrides.onPremAmortizationMonths ?? ABES_RATE_CARD.onPremise.amortizationMonths;
  const storageRate = pricingOverrides.storagePerGbMonth ?? ABES_RATE_CARD.storagePerGbMonth;
  const transferRate = pricingOverrides.dataTransferPerGb ?? ABES_RATE_CARD.dataTransferPerGb;
  const targetUtil = pricingOverrides.targetUtilization ?? TARGET_UTILIZATION;

  const hourlyTraffic =
    Array.isArray(workload.hourlyTraffic) && workload.hourlyTraffic.length === 24
      ? workload.hourlyTraffic
      : Array(24).fill(Math.max(1, Number(workload.concurrentPeakUsers) || 100));

  const peakRps = Math.max(0, ...hourlyTraffic);
  const storageGb = Math.max(0, Number(workload.storageGb) || 0);
  const bandwidthGb = Math.max(0, Number(workload.bandwidthGb) || 0);
  const users = Math.max(1, Math.round(Number(workload.users) || 1));

  // Shared metered add-ons (applied once per cloud option, zero if 0 GB)
  const storageCost = round2(storageGb * storageRate); // Storage GB × ₹2
  const transferCost = round2(bandwidthGb * transferRate); // Data transfer GB × ₹5

  // Select VM tier & resolve effective hourly price
  const baseTier = selectIaasVmTier(peakRps, workload.vmTier);
  const vmPriceMap = { small: smallPrice, medium: mediumPrice, large: largePrice };
  const iaasHourlyPrice = vmPriceMap[baseTier.id] ?? baseTier.hourlyPrice;
  const iaasInstances = calculateRequiredInstances(peakRps, baseTier.capacityRps, targetUtil);

  // 1. On-Demand IaaS: instances × hourly price × 720
  const iaasComputeCost = round2(iaasInstances * iaasHourlyPrice * HOURS_PER_MONTH);
  const iaasTotal = round2(iaasComputeCost + storageCost + transferCost);

  // 2. Reserved IaaS: instances × hourly price × 720 × 0.60 (40% discount)
  const reservedComputeCost = round2(iaasInstances * iaasHourlyPrice * HOURS_PER_MONTH * reservedMult);
  const reservedSavings = round2(iaasComputeCost - reservedComputeCost);
  const reservedTotal = round2(reservedComputeCost + storageCost + transferCost);

  // 3. PaaS: instances × ₹6 × 720 (capacity 150 RPS/instance)
  const paasInstances = calculateRequiredInstances(peakRps, ABES_RATE_CARD.paas.capacityRps, targetUtil);
  const paasComputeCost = round2(paasInstances * paasPrice * HOURS_PER_MONTH);
  const paasTotal = round2(paasComputeCost + storageCost + transferCost);

  // 4. SaaS: users × ₹150 (strictly per-user; NOT VM-based; bundled storage/transfer to avoid double-charging)
  const saasComputeCost = 0;
  const saasLicenseCost = round2(users * saasSeatPrice);
  const saasTotal = saasLicenseCost;

  // 5. On-Premise: (₹2,40,000 / 36 months) + ₹3,000 upkeep per 400 RPS server
  const onPremServers = calculateRequiredInstances(
    peakRps,
    ABES_RATE_CARD.onPremise.capacityRps,
    targetUtil
  );
  const onPremOneTimeHardware = round2(onPremServers * onPremHardware);
  const onPremMonthlyAmortization = round2(onPremOneTimeHardware / onPremMonths);
  const onPremMonthlyUpkeep = round2(onPremServers * onPremUpkeep);
  const onPremMonthlyTotal = round2(onPremMonthlyAmortization + onPremMonthlyUpkeep);

  // Primary 3 service models (used by existing stacked cost charts & recommendation cards)
  const serviceModels = [
    {
      model: "IaaS",
      label: "IaaS (On-Demand)",
      vmTier: baseTier.name,
      instances: iaasInstances,
      capacityPerInstance: baseTier.capacityRps,
      hourlyRate: iaasHourlyPrice,
      compute: iaasComputeCost,
      storage: storageCost,
      network: transferCost,
      licensing: 0,
      operations: 0,
      total: iaasTotal,
      formula: `${iaasInstances} × ₹${iaasHourlyPrice}/hr × 720h + ${storageGb}GB×₹${storageRate} + ${bandwidthGb}GB×₹${transferRate}`,
    },
    {
      model: "PaaS",
      label: "PaaS (Managed)",
      vmTier: ABES_RATE_CARD.paas.name,
      instances: paasInstances,
      capacityPerInstance: ABES_RATE_CARD.paas.capacityRps,
      hourlyRate: paasPrice,
      compute: paasComputeCost,
      storage: storageCost,
      network: transferCost,
      licensing: 0,
      operations: 0,
      total: paasTotal,
      formula: `${paasInstances} × ₹${paasPrice}/hr × 720h + ${storageGb}GB×₹${storageRate} + ${bandwidthGb}GB×₹${transferRate}`,
    },
    {
      model: "SaaS",
      label: "SaaS (Per-User)",
      vmTier: "Unlimited (Seat-Based)",
      instances: 0,
      capacityPerInstance: Infinity,
      hourlyRate: 0,
      compute: saasComputeCost,
      storage: 0,
      network: 0,
      licensing: saasLicenseCost,
      operations: 0,
      total: saasTotal,
      formula: `${users.toLocaleString()} users × ₹${saasSeatPrice}/user/mo (storage & egress bundled)`,
    },
  ];

  // Full 5-option ABES comparison table
  const allOptions = [
    {
      id: "iaas-on-demand",
      label: "On-Demand IaaS",
      category: "Cloud · Flexible",
      instances: iaasInstances,
      spec: `${baseTier.name} (${baseTier.capacityRps} RPS · ₹${iaasHourlyPrice}/hr)`,
      compute: iaasComputeCost,
      storage: storageCost,
      transfer: transferCost,
      licensing: 0,
      oneTimeHardware: 0,
      monthlyAmortization: 0,
      monthlyUpkeep: 0,
      total: iaasTotal,
      annual: round2(iaasTotal * 12),
      formula: `${iaasInstances} × ₹${iaasHourlyPrice} × 720 + ₹${storageCost} + ₹${transferCost}`,
    },
    {
      id: "iaas-reserved",
      label: "Reserved IaaS (40% Off)",
      category: "Cloud · 1-Yr Commit",
      instances: iaasInstances,
      spec: `${baseTier.name} (${baseTier.capacityRps} RPS · 0.60× rate)`,
      compute: reservedComputeCost,
      storage: storageCost,
      transfer: transferCost,
      licensing: 0,
      oneTimeHardware: 0,
      monthlyAmortization: 0,
      monthlyUpkeep: 0,
      total: reservedTotal,
      annual: round2(reservedTotal * 12),
      savingsVsOnDemand: reservedSavings,
      formula: `${iaasInstances} × ₹${iaasHourlyPrice} × 720 × 0.60 + ₹${storageCost} + ₹${transferCost}`,
    },
    {
      id: "paas",
      label: "PaaS Instance",
      category: "Cloud · Managed",
      instances: paasInstances,
      spec: `PaaS (${ABES_RATE_CARD.paas.capacityRps} RPS · ₹${paasPrice}/hr)`,
      compute: paasComputeCost,
      storage: storageCost,
      transfer: transferCost,
      licensing: 0,
      oneTimeHardware: 0,
      monthlyAmortization: 0,
      monthlyUpkeep: 0,
      total: paasTotal,
      annual: round2(paasTotal * 12),
      formula: `${paasInstances} × ₹${paasPrice} × 720 + ₹${storageCost} + ₹${transferCost}`,
    },
    {
      id: "saas",
      label: "SaaS Subscription",
      category: "Per-User · Unlimited",
      instances: 0,
      spec: `${users.toLocaleString()} users × ₹${saasSeatPrice}/mo`,
      compute: 0,
      storage: 0,
      transfer: 0,
      licensing: saasLicenseCost,
      oneTimeHardware: 0,
      monthlyAmortization: 0,
      monthlyUpkeep: 0,
      total: saasTotal,
      annual: round2(saasTotal * 12),
      formula: `${users.toLocaleString()} × ₹${saasSeatPrice} (per-user model; no VMs)`,
    },
    {
      id: "on-premise",
      label: "On-Premise Server",
      category: "CapEx · 36-mo Amort.",
      instances: onPremServers,
      spec: `${onPremServers} × Server (400 RPS · ₹${onPremHardware.toLocaleString("en-IN")} one-time)`,
      compute: 0,
      storage: 0,
      transfer: 0,
      licensing: 0,
      oneTimeHardware: onPremOneTimeHardware,
      monthlyAmortization: onPremMonthlyAmortization,
      monthlyUpkeep: onPremMonthlyUpkeep,
      total: onPremMonthlyTotal,
      annual: round2(onPremMonthlyTotal * 12),
      formula: `(₹${onPremOneTimeHardware.toLocaleString("en-IN")} / ${onPremMonths}) + ₹${onPremMonthlyUpkeep.toLocaleString("en-IN")} upkeep`,
    },
  ];

  // Deployment model comparison derived strictly from ABES rate card (no invented markups)
  const deploymentModels = [
    {
      model: "Public",
      label: "Public Cloud",
      infrastructure: iaasComputeCost,
      networking: round2(storageCost + transferCost),
      operations: 0,
      total: iaasTotal,
      billingModel: `On-Demand ${baseTier.name} (720h)`,
      annual: round2(iaasTotal * 12),
    },
    {
      model: "Private",
      label: "Private Cloud (On-Prem)",
      infrastructure: onPremMonthlyAmortization,
      networking: 0,
      operations: onPremMonthlyUpkeep,
      total: onPremMonthlyTotal,
      billingModel: `₹${onPremOneTimeHardware.toLocaleString("en-IN")} one-time / ${onPremMonths} mo`,
      annual: round2(onPremMonthlyTotal * 12),
    },
    {
      model: "Hybrid",
      label: "Hybrid Cloud",
      infrastructure: round2(onPremMonthlyAmortization + reservedComputeCost * 0.5),
      networking: round2(storageCost * 0.5 + transferCost * 0.5),
      operations: onPremMonthlyUpkeep,
      total: round2(
        onPremMonthlyAmortization +
          onPremMonthlyUpkeep +
          reservedComputeCost * 0.5 +
          storageCost * 0.5 +
          transferCost * 0.5
      ),
      billingModel: "On-Prem Base + 50% Reserved Cloud Burst",
      annual: round2(
        (onPremMonthlyAmortization +
          onPremMonthlyUpkeep +
          reservedComputeCost * 0.5 +
          storageCost * 0.5 +
          transferCost * 0.5) *
          12
      ),
    },
    {
      model: "Community",
      label: "Community Cloud",
      infrastructure: reservedComputeCost,
      networking: round2(storageCost + transferCost),
      operations: 0,
      total: reservedTotal,
      billingModel: "Reserved IaaS rate (40% committed discount)",
      annual: round2(reservedTotal * 12),
    },
  ];

  const lowestService = [...serviceModels].sort((a, b) => a.total - b.total)[0];
  const highestService = [...serviceModels].sort((a, b) => b.total - a.total)[0];
  const lowestOption = [...allOptions].sort((a, b) => a.total - b.total)[0];
  const lowestDeploy = [...deploymentModels].sort((a, b) => a.total - b.total)[0];

  return {
    currency: "INR",
    billingPeriodHours: HOURS_PER_MONTH,
    peakRps,
    storageGb,
    bandwidthGb,
    storageCost,
    transferCost,
    vmTier: baseTier,
    iaasInstances,
    paasInstances,
    onPremServers,
    onPremOneTimeHardware,
    onPremMonthlyAmortization,
    onPremMonthlyUpkeep,
    reservedSavings,
    serviceModels,
    allOptions,
    deploymentModels,
    lowestServiceModel: lowestService.model,
    lowestServiceCost: lowestService.total,
    highestServiceCost: highestService.total,
    maxServiceSpread: round2(highestService.total - lowestService.total),
    lowestOptionLabel: lowestOption.label,
    lowestOptionCost: lowestOption.total,
    lowestDeploymentModel: lowestDeploy.model,
    lowestDeploymentCost: lowestDeploy.total,
    effectiveComputeHours: HOURS_PER_MONTH,
    region: "ABES Cloud (India · INR)",
    regionMultiplier: 1.0,
    assumptions: [
      `Billing period: 30 days = ${HOURS_PER_MONTH} hours.`,
      `Target utilisation: ${Math.round(targetUtil * 100)}% (instances = ceil(RPS / (capacity × 0.70))).`,
      `Reserved IaaS applies a 40% discount (× 0.60) on compute across ${HOURS_PER_MONTH}h.`,
      `SaaS (₹${saasSeatPrice}/user/month) is purely per-user; storage & egress are bundled to avoid double-charging.`,
      `On-premise hardware (₹${onPremHardware.toLocaleString("en-IN")}/server) is a one-time purchase amortised over ${onPremMonths} months (₹${round2(onPremHardware / onPremMonths).toLocaleString("en-IN")}/mo) plus ₹${onPremUpkeep.toLocaleString("en-IN")}/mo upkeep.`,
      `Hybrid Cloud models an explicit 100% on-prem base plus 50% reserved cloud burst with no invented interconnect fees.`,
    ],
  };
}
