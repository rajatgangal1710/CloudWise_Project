import {
  ABES_RATE_CARD,
  DAYS_PER_MONTH,
  HOURS_PER_MONTH,
} from "./constants.js";

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * BONUS MODULE:
 * 1. Break-even analysis comparing cumulative On-Premise CapEx + upkeep
 *    against Cloud monthly spend (On-Demand IaaS, Reserved IaaS, PaaS) over 36 months.
 * 2. Mixed Reserved + On-Demand instance strategy finding the optimal base
 *    count `k` (0..fixedInstances) that minimizes total monthly compute cost.
 */
export function computeBreakEvenAnalysis(costs, horizonMonths = 36) {
  const onPremUpfront = costs.onPremOneTimeHardware || 0;
  const onPremUpkeep = costs.onPremMonthlyUpkeep || 0;

  const onDemandMonthly =
    costs.allOptions?.find((o) => o.id === "iaas-on-demand")?.total ?? 0;
  const reservedMonthly =
    costs.allOptions?.find((o) => o.id === "iaas-reserved")?.total ?? 0;
  const paasMonthly = costs.allOptions?.find((o) => o.id === "paas")?.total ?? 0;

  let breakEvenOnDemandMonth = null;
  let breakEvenReservedMonth = null;
  let breakEvenPaasMonth = null;

  const series = [];
  for (let m = 0; m <= horizonMonths; m++) {
    const onPremCumulative = round2(onPremUpfront + onPremUpkeep * m);
    const onDemandCumulative = round2(onDemandMonthly * m);
    const reservedCumulative = round2(reservedMonthly * m);
    const paasCumulative = round2(paasMonthly * m);

    if (m > 0 && breakEvenOnDemandMonth === null && onDemandCumulative >= onPremCumulative) {
      breakEvenOnDemandMonth = m;
    }
    if (m > 0 && breakEvenReservedMonth === null && reservedCumulative >= onPremCumulative) {
      breakEvenReservedMonth = m;
    }
    if (m > 0 && breakEvenPaasMonth === null && paasCumulative >= onPremCumulative) {
      breakEvenPaasMonth = m;
    }

    series.push({
      month: m,
      label: `M${m}`,
      onPremise: onPremCumulative,
      onDemandIaas: onDemandCumulative,
      reservedIaas: reservedCumulative,
      paas: paasCumulative,
    });
  }

  return {
    horizonMonths,
    onPremUpfront,
    onPremUpkeep,
    onDemandMonthly,
    reservedMonthly,
    paasMonthly,
    breakEvenOnDemandMonth,
    breakEvenReservedMonth,
    breakEvenPaasMonth,
    series,
    summary:
      breakEvenOnDemandMonth !== null
        ? `On-Premise breaks even with On-Demand IaaS at Month ${breakEvenOnDemandMonth} (${breakEvenReservedMonth !== null ? `Month ${breakEvenReservedMonth} vs Reserved IaaS` : "Reserved IaaS stays cheaper beyond 36 months"}).`
        : "On-Demand IaaS remains less expensive than On-Premise hardware + upkeep across the entire 36-month horizon.",
  };
}

export function computeMixedInstanceStrategy(scaling) {
  const hourly = scaling.hourly || [];
  const rate = scaling.instanceHourlyCost || ABES_RATE_CARD.iaas.small.hourlyPrice;
  const reservedRate = rate * ABES_RATE_CARD.reservedMultiplier; // 40% discount
  const maxInstances = scaling.fixedInstances || 1;

  let best = null;
  const candidates = [];

  for (let reservedBase = 0; reservedBase <= maxInstances; reservedBase++) {
    const reservedMonthly = reservedBase * reservedRate * HOURS_PER_MONTH;
    let dailyBurstCost = 0;
    for (const h of hourly) {
      const burstInstances = Math.max(0, (h.available ?? h.required ?? 1) - reservedBase);
      dailyBurstCost += burstInstances * rate;
    }
    const onDemandBurstMonthly = dailyBurstCost * DAYS_PER_MONTH;
    const totalMonthly = round2(reservedMonthly + onDemandBurstMonthly);

    const entry = {
      reservedBase,
      reservedMonthly: round2(reservedMonthly),
      onDemandBurstMonthly: round2(onDemandBurstMonthly),
      totalMonthly,
    };
    candidates.push(entry);
    if (!best || entry.totalMonthly < best.totalMonthly) {
      best = entry;
    }
  }

  const allOnDemandElastic = scaling.metrics?.monthlyElasticCost ?? 0;
  const allReservedFixed = scaling.metrics?.reservedFixedMonthly ?? 0;
  const savingsVsElastic = round2(allOnDemandElastic - (best?.totalMonthly ?? 0));
  const savingsVsReserved = round2(allReservedFixed - (best?.totalMonthly ?? 0));

  return {
    optimal: best,
    candidates,
    allOnDemandElastic,
    allReservedFixed,
    savingsVsElastic,
    savingsVsReserved,
    summary: best
      ? `Optimal mix: ${best.reservedBase} Reserved base instance(s) + elastic On-Demand burst = ₹${best.totalMonthly.toLocaleString("en-IN")}/mo (saves ₹${Math.max(0, savingsVsElastic).toLocaleString("en-IN")}/mo vs pure elastic and ₹${Math.max(0, savingsVsReserved).toLocaleString("en-IN")}/mo vs 100% reserved fixed).`
      : "Unable to calculate mixed strategy.",
  };
}
