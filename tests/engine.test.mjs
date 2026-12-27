import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { ABES_RATE_CARD, HOURS_PER_MONTH } from "../src/lib/engine/constants.js";
import { validateWorkloadPayload, normalizeWorkload } from "../src/lib/validation/workloadSchema.js";
import { calculateCosts, calculateRequiredInstances, selectIaasVmTier } from "../src/lib/engine/costEngine.js";
import { simulateScaling } from "../src/lib/engine/scalingEngine.js";
import { evaluateRecommendations } from "../src/lib/engine/advisorEngine.js";
import { evaluateWorkload } from "../src/lib/engine/evaluator.js";
import { computeBreakEvenAnalysis, computeMixedInstanceStrategy } from "../src/lib/engine/analyticsEngine.js";

describe("ABES Cloud Calculation Engine — Rate Card & Formulas", () => {
  it("1. Minimum workload (1 user, 1 RPS, 0 storage, 0 transfer)", () => {
    const workload = normalizeWorkload({
      name: "Min Test",
      users: 1,
      storageGb: 0,
      bandwidthGb: 0,
      vmTier: "small",
      hourlyTraffic: Array(24).fill(1),
    });
    const costs = calculateCosts(workload);

    // 1 Small VM × ₹4 × 720 = ₹2,880
    assert.equal(costs.iaasInstances, 1);
    assert.equal(costs.storageCost, 0);
    assert.equal(costs.transferCost, 0);

    const iaas = costs.allOptions.find((o) => o.id === "iaas-on-demand");
    const reserved = costs.allOptions.find((o) => o.id === "iaas-reserved");
    const paas = costs.allOptions.find((o) => o.id === "paas");
    const saas = costs.allOptions.find((o) => o.id === "saas");
    const onPrem = costs.allOptions.find((o) => o.id === "on-premise");

    assert.equal(iaas.compute, 2880);
    assert.equal(iaas.total, 2880);
    // Reserved IaaS: 2880 × 0.60 = ₹1,728
    assert.equal(reserved.compute, 1728);
    // PaaS: 1 × ₹6 × 720 = ₹4,320
    assert.equal(paas.compute, 4320);
    // SaaS: 1 × ₹150 = ₹150 (NOT VM-based)
    assert.equal(saas.compute, 0);
    assert.equal(saas.total, 150);
    // On-Premise: (₹2,40,000 / 36) + ₹3,000 = ₹6,666.67 + ₹3,000 = ₹9,666.67
    assert.equal(onPrem.oneTimeHardware, 240000);
    assert.equal(onPrem.monthlyAmortization, 6666.67);
    assert.equal(onPrem.monthlyUpkeep, 3000);
    assert.equal(onPrem.total, 9666.67);
  });

  it("2. Maximum workload (high users, high RPS, large storage & transfer)", () => {
    const workload = normalizeWorkload({
      name: "Max Test",
      users: 10000,
      storageGb: 10000,
      bandwidthGb: 5000,
      vmTier: "large",
      hourlyTraffic: Array(24).fill(1400),
    });
    const costs = calculateCosts(workload);

    // 1400 / (400 × 0.70) = 1400 / 280 = exactly 5 Large VMs
    assert.equal(costs.iaasInstances, 5);
    assert.equal(costs.storageCost, 20000); // 10,000 × ₹2
    assert.equal(costs.transferCost, 25000); // 5,000 × ₹5

    const iaas = costs.allOptions.find((o) => o.id === "iaas-on-demand");
    // Compute: 5 × ₹16 × 720 = ₹57,600; Total: ₹57,600 + ₹20,000 + ₹25,000 = ₹1,02,600
    assert.equal(iaas.compute, 57600);
    assert.equal(iaas.total, 102600);

    // PaaS: ceil(1400 / (150 × 0.70)) = ceil(1400 / 105) = 14 instances × ₹6 × 720 = ₹60,480
    assert.equal(costs.paasInstances, 14);
    const paas = costs.allOptions.find((o) => o.id === "paas");
    assert.equal(paas.compute, 60480);
    assert.equal(paas.total, 60480 + 20000 + 25000);

    // SaaS: 10,000 × ₹150 = ₹15,00,000
    const saas = costs.allOptions.find((o) => o.id === "saas");
    assert.equal(saas.total, 1500000);
  });

  it("3. Zero storage produces exactly ₹0 storage cost", () => {
    const workload = normalizeWorkload({ storageGb: 0, bandwidthGb: 100 });
    const costs = calculateCosts(workload);
    assert.equal(costs.storageCost, 0);
    assert.equal(costs.transferCost, 500);
  });

  it("4. Zero data transfer produces exactly ₹0 transfer cost", () => {
    const workload = normalizeWorkload({ storageGb: 100, bandwidthGb: 0 });
    const costs = calculateCosts(workload);
    assert.equal(costs.storageCost, 200);
    assert.equal(costs.transferCost, 0);
  });

  it("5. Sudden traffic increase triggers SLA breach & recovers after 1-hour delay", () => {
    // Small VM capacity = 100 RPS (70% target = 70 RPS/instance)
    // Hours 0..4: 50 RPS (1 instance)
    // Hour 5: sudden jump to 280 RPS (requires ceil(280/70) = 4 instances!)
    // Hour 5 MUST stay at 1 available instance -> 280 > 100 capacity -> SLA BREACH!
    // Hour 6: the 4 instances requested at hour 5 arrive -> 280 <= 400 capacity -> NO BREACH!
    const traffic = Array(24).fill(50);
    traffic[5] = 280;
    traffic[6] = 280;

    const workload = normalizeWorkload({
      vmTier: "small",
      hourlyTraffic: traffic,
    });
    const sim = simulateScaling(workload);

    assert.equal(sim.hourly[4].available, 1);
    assert.equal(sim.hourly[5].required, 4);
    assert.equal(sim.hourly[5].available, 1, "Scale-up must NOT be instant during hour 5!");
    assert.equal(sim.hourly[5].slaBreach, true, "Hour 5 must be flagged as SLA breach!");
    assert.equal(sim.hourly[6].available, 4, "Requested instances must arrive at hour 6!");
    assert.equal(sim.hourly[6].slaBreach, false, "Hour 6 should recover with 4 instances!");
    assert.equal(sim.metrics.slaBreaches, 1);
  });

  it("6. Peak-hour traffic sets fixed provisioning to max required instances across 24h", () => {
    const traffic = Array(24).fill(40);
    traffic[18] = 560; // Medium VM (200 RPS × 0.70 = 140) -> 560 / 140 = 4 instances
    const workload = normalizeWorkload({ vmTier: "medium", hourlyTraffic: traffic });
    const sim = simulateScaling(workload);

    assert.equal(sim.fixedInstances, 4);
    // Fixed monthly compute: 4 × ₹8 × 720 = ₹23,040
    assert.equal(sim.metrics.monthlyFixedCost, 4 * 8 * HOURS_PER_MONTH);
    assert.ok(sim.metrics.monthlyElasticCost < sim.metrics.monthlyFixedCost);
    assert.ok(sim.metrics.savingsPct > 50);
    assert.ok(sim.metrics.overProvisioningWastePct > 50);
  });

  it("7. Low traffic (including 0 RPS) enforces minimum 1 instance", () => {
    assert.equal(calculateRequiredInstances(0, 100, 0.7), 1);
    assert.equal(calculateRequiredInstances(10, 100, 0.7), 1);

    const workload = normalizeWorkload({ vmTier: "small", hourlyTraffic: Array(24).fill(0) });
    const sim = simulateScaling(workload);
    assert.ok(sim.hourly.every((h) => h.required === 1 && h.available === 1));
    assert.equal(sim.metrics.slaBreaches, 0);
  });

  it("8. Scaling delay never makes requested instances available in the same hour", () => {
    const traffic = Array(24).fill(60);
    traffic[10] = 180; // Needs 3 small VMs (180 / 70 = 2.57 -> 3)
    const workload = normalizeWorkload({ vmTier: "small", hourlyTraffic: traffic });
    const sim = simulateScaling(workload);

    assert.equal(sim.scaleUpDelayHours, 1);
    assert.equal(sim.hourly[10].required, 3);
    assert.equal(sim.hourly[10].available, 1);
    assert.match(sim.hourly[10].scalingAction, /scale-up → 3/);
    assert.equal(sim.hourly[11].available, 3);
    // Hour 11 traffic drops back to 60 -> scales down for hour 12
    assert.equal(sim.hourly[12].available, 1);
  });

  it("9. Reserved IaaS applies exact 40% discount (× 0.60)", () => {
    const workload = normalizeWorkload({
      vmTier: "large",
      storageGb: 200,
      bandwidthGb: 100,
      hourlyTraffic: Array(24).fill(280), // 1 Large VM (400 × 0.70 = 280)
    });
    const costs = calculateCosts(workload);
    const onDemand = costs.allOptions.find((o) => o.id === "iaas-on-demand");
    const reserved = costs.allOptions.find((o) => o.id === "iaas-reserved");

    // On-demand compute: 1 × ₹16 × 720 = ₹11,520
    assert.equal(onDemand.compute, 11520);
    // Reserved compute: ₹11,520 × 0.60 = ₹6,912 (40% savings = ₹4,608)
    assert.equal(reserved.compute, 6912);
    assert.equal(reserved.savingsVsOnDemand, 4608);
    // Storage & transfer are NOT discounted by reserved compute rate
    assert.equal(reserved.storage, onDemand.storage);
    assert.equal(reserved.transfer, onDemand.transfer);
  });

  it("10. On-premise hardware amortisation (₹2,40,000 / 36 + ₹3,000 upkeep per server)", () => {
    // 500 RPS peak -> On-prem server capacity 400 × 0.70 = 280 RPS -> ceil(500/280) = 2 servers
    const workload = normalizeWorkload({ hourlyTraffic: Array(24).fill(500) });
    const costs = calculateCosts(workload);
    const onPrem = costs.allOptions.find((o) => o.id === "on-premise");

    assert.equal(costs.onPremServers, 2);
    assert.equal(onPrem.oneTimeHardware, 480000);
    assert.equal(onPrem.monthlyAmortization, Math.round((480000 / 36) * 100) / 100);
    assert.equal(onPrem.monthlyUpkeep, 6000);
    assert.equal(onPrem.total, Math.round((480000 / 36 + 6000) * 100) / 100);
  });

  it("Rejects invalid payloads cleanly", () => {
    assert.equal(validateWorkloadPayload(null).valid, false);
    assert.equal(validateWorkloadPayload({ storageGb: -5 }).valid, false);
    assert.equal(validateWorkloadPayload({ bandwidthGb: -1 }).valid, false);
    assert.equal(validateWorkloadPayload({ hourlyTraffic: [10, 20] }).valid, false);
    assert.equal(validateWorkloadPayload({ hourlyTraffic: Array(24).fill(-3) }).valid, false);
    assert.equal(
      validateWorkloadPayload({ storageGb: 0, bandwidthGb: 0, hourlyTraffic: Array(24).fill(0) }).valid,
      true
    );
  });

  it("Deterministic recommendations honour OS control, SaaS, PaaS, and campus residency rules", () => {
    const campusErp = evaluateRecommendations(
      normalizeWorkload({
        workloadType: "enterprise-erp",
        osControlRequired: true,
        dataOnCampus: true,
        managedPreferred: false,
        readyToUsePreferred: false,
        hasLegacySystems: true,
        users: 1200,
      })
    );
    assert.equal(campusErp.recommendedServiceModel, "IaaS");
    assert.ok(["Private", "Hybrid"].includes(campusErp.recommendedDeploymentModel));
    assert.ok(campusErp.primary && campusErp.alternative);

    const managedWeb = evaluateRecommendations(
      normalizeWorkload({
        workloadType: "web-app",
        osControlRequired: false,
        dataOnCampus: false,
        managedPreferred: true,
        readyToUsePreferred: false,
      })
    );
    assert.equal(managedWeb.recommendedServiceModel, "PaaS");
    assert.equal(managedWeb.recommendedDeploymentModel, "Public");

    const turnkey = evaluateRecommendations(
      normalizeWorkload({
        workloadType: "internal-tool",
        osControlRequired: false,
        readyToUsePreferred: true,
        managedPreferred: false,
        users: 80,
      })
    );
    assert.equal(turnkey.recommendedServiceModel, "SaaS");

    // Identical input always produces identical deterministic output
    const run1 = evaluateWorkload({ name: "Determinism", users: 100 });
    const run2 = evaluateWorkload({ name: "Determinism", users: 100 });
    assert.deepEqual(run1.advisor.serviceScores, run2.advisor.serviceScores);
    assert.deepEqual(run1.costs.allOptions, run2.costs.allOptions);
    assert.equal(selectIaasVmTier(60, "auto").id, "small");
    assert.equal(selectIaasVmTier(140, "auto").id, "medium");
    assert.equal(selectIaasVmTier(300, "auto").id, "large");
    assert.equal(ABES_RATE_CARD.currency, "INR");
  });

  it("Bonus: Break-even analysis and mixed reserved + on-demand strategy", () => {
    const traffic = Array(24).fill(70); // Base 1 Small VM steady
    traffic[18] = 280; // Peak 4 Small VMs
    const evalData = evaluateWorkload({
      vmTier: "small",
      storageGb: 0,
      bandwidthGb: 0,
      hourlyTraffic: traffic,
    });

    const breakEven = computeBreakEvenAnalysis(evalData.costs, 36);
    assert.equal(breakEven.series.length, 37);
    assert.equal(breakEven.series[0].onPremise, 240000);
    assert.equal(breakEven.series[0].onDemandIaas, 0);

    const mixed = computeMixedInstanceStrategy(evalData.scaling);
    assert.ok(mixed.optimal);
    assert.ok(mixed.optimal.totalMonthly <= evalData.scaling.metrics.monthlyElasticCost);
    assert.ok(mixed.optimal.totalMonthly <= evalData.scaling.metrics.reservedFixedMonthly);
  });
});
