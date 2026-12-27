import { DEPLOYMENT_MODEL_INFO, SERVICE_MODEL_INFO } from "./constants.js";

function clampScore(value) {
  return Math.round(Math.min(99, Math.max(10, value)));
}

/**
 * Deterministic, explainable Cloud Recommendation Engine.
 * Never produces random scores.
 *
 * Returns primary & alternative recommendations for BOTH:
 * - Service models: IaaS, PaaS, SaaS
 * - Deployment models: Public, Private, Hybrid, Community
 * along with explicit reasons, advantages, disadvantages, and point deltas.
 */
export function evaluateRecommendations(workload) {
  // ---------------- Service Model Scoring ----------------
  const serviceScores = { IaaS: 48, PaaS: 54, SaaS: 42 };
  const serviceReasons = [];

  // Rule 1: OS-level control required -> strongly favours IaaS
  if (workload.osControlRequired) {
    serviceScores.IaaS += 30;
    serviceScores.PaaS -= 12;
    serviceScores.SaaS -= 24;
    serviceReasons.push({
      factor: "OS-Level Control Required",
      input: "Yes",
      impact: "Direct operating system, kernel, or root-level access requires virtual machines (IaaS).",
      deltas: { IaaS: 30, PaaS: -12, SaaS: -24 },
    });
  } else {
    serviceScores.PaaS += 8;
    serviceScores.SaaS += 6;
    serviceReasons.push({
      factor: "OS-Level Control Required",
      input: "No",
      impact: "No OS-level requirement allows managed PaaS or turnkey SaaS to eliminate patching overhead.",
      deltas: { IaaS: 0, PaaS: 8, SaaS: 6 },
    });
  }

  // Rule 2: Managed application infrastructure preferred -> favours PaaS
  if (workload.managedPreferred) {
    serviceScores.PaaS += 18;
    serviceScores.IaaS -= 4;
    serviceReasons.push({
      factor: "Managed App Infrastructure",
      input: "Preferred",
      impact: "Preference for managed runtimes and automated deployments elevates PaaS.",
      deltas: { IaaS: -4, PaaS: 18, SaaS: 0 },
    });
  }

  // Rule 3: Ready-to-use software preferred -> favours SaaS
  if (workload.readyToUsePreferred) {
    serviceScores.SaaS += 28;
    serviceScores.PaaS -= 6;
    serviceScores.IaaS -= 12;
    serviceReasons.push({
      factor: "Ready-to-Use Software",
      input: "Preferred",
      impact: "Standard turnkey software eliminates custom coding and infrastructure maintenance (SaaS).",
      deltas: { IaaS: -12, PaaS: -6, SaaS: 28 },
    });
  }

  // Rule 4: Workload type alignment
  const typeBoosts = {
    "internal-tool": { IaaS: -10, PaaS: 2, SaaS: 24, note: "Internal tools (CRM/helpdesk) map naturally to SaaS." },
    "saas-product": { IaaS: 2, PaaS: 14, SaaS: -8, note: "Custom SaaS/LMS products deploy cleanly on managed PaaS." },
    "web-app": { IaaS: 2, PaaS: 12, SaaS: -12, note: "Web/API applications benefit from PaaS scaling and CI/CD." },
    "data-analytics": { IaaS: 12, PaaS: 6, SaaS: -10, note: "Compute-heavy analytics pipelines favour custom IaaS tuning." },
    "enterprise-erp": { IaaS: 16, PaaS: 0, SaaS: 4, note: "Enterprise/College ERP workloads often require deep control and integrations." },
  }[workload.workloadType] || { IaaS: 0, PaaS: 0, SaaS: 0, note: "Balanced workload profile." };

  serviceScores.IaaS += typeBoosts.IaaS;
  serviceScores.PaaS += typeBoosts.PaaS;
  serviceScores.SaaS += typeBoosts.SaaS;
  serviceReasons.push({
    factor: "Workload Archetype",
    input: workload.workloadType.replace("-", " "),
    impact: typeBoosts.note,
    deltas: { IaaS: typeBoosts.IaaS, PaaS: typeBoosts.PaaS, SaaS: typeBoosts.SaaS },
  });

  // Rule 5: Per-user economics (ABES rate card: SaaS = ₹150/user/month)
  if (workload.users >= 1000) {
    serviceScores.SaaS -= 14;
    serviceScores.PaaS += 4;
    serviceScores.IaaS += 6;
    serviceReasons.push({
      factor: "Per-User SaaS Economics",
      input: `${workload.users.toLocaleString()} users`,
      impact: "At ₹150/user/month, large user counts make VM-based PaaS/IaaS significantly more economical.",
      deltas: { IaaS: 6, PaaS: 4, SaaS: -14 },
    });
  } else if (workload.users <= 150) {
    serviceScores.SaaS += 8;
    serviceReasons.push({
      factor: "Per-User SaaS Economics",
      input: `${workload.users.toLocaleString()} users`,
      impact: "Smaller user counts keep ₹150/user/month SaaS subscriptions very cost-predictable.",
      deltas: { IaaS: 0, PaaS: 0, SaaS: 8 },
    });
  }

  // Rule 6: Legacy dependencies & team size
  if (workload.hasLegacySystems) {
    serviceScores.IaaS += 14;
    serviceScores.PaaS -= 4;
    serviceScores.SaaS -= 14;
    serviceReasons.push({
      factor: "Legacy System Dependencies",
      input: "Present",
      impact: "Lift-and-shift legacy applications strongly favour IaaS compatibility.",
      deltas: { IaaS: 14, PaaS: -4, SaaS: -14 },
    });
  }

  const teamDelta =
    workload.teamSize <= 2
      ? { IaaS: -10, PaaS: 8, SaaS: 10, note: "Lean engineering team minimizes ops overhead via SaaS/PaaS." }
      : workload.teamSize >= 8
        ? { IaaS: 10, PaaS: 4, SaaS: -6, note: "Larger team can operate IaaS clusters and capture reserved discounts." }
        : { IaaS: 0, PaaS: 6, SaaS: 2, note: "Mid-sized team gains peak delivery velocity on managed PaaS." };

  serviceScores.IaaS += teamDelta.IaaS;
  serviceScores.PaaS += teamDelta.PaaS;
  serviceScores.SaaS += teamDelta.SaaS;
  serviceReasons.push({
    factor: "Engineering Team Size",
    input: `${workload.teamSize} devs`,
    impact: teamDelta.note,
    deltas: { IaaS: teamDelta.IaaS, PaaS: teamDelta.PaaS, SaaS: teamDelta.SaaS },
  });

  const finalServiceScores = {
    IaaS: clampScore(serviceScores.IaaS),
    PaaS: clampScore(serviceScores.PaaS),
    SaaS: clampScore(serviceScores.SaaS),
  };

  const serviceRanking = Object.entries(finalServiceScores)
    .map(([key, score]) => ({ key, score, ...SERVICE_MODEL_INFO[key] }))
    .sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));

  // ---------------- Deployment Model Scoring ----------------
  const deployScores = { Public: 64, Private: 38, Hybrid: 46, Community: 30 };
  const deployReasons = [];

  // Derive actual peak-to-trough swing from 24-hour RPS series
  const traffic = Array.isArray(workload.hourlyTraffic) ? workload.hourlyTraffic : [];
  const peakRps = traffic.length ? Math.max(...traffic) : 0;
  const minRps = traffic.length ? Math.min(...traffic.filter((v) => v > 0), peakRps) : 0;
  const swingRatio = minRps > 0 ? peakRps / minRps : 1;

  // Rule A: Campus data residency requirement (strict)
  if (workload.dataOnCampus) {
    deployScores.Public -= 32;
    deployScores.Private += 28;
    deployScores.Hybrid += 22;
    deployScores.Community += 4;
    deployReasons.push({
      factor: "Campus Data Residency",
      input: "Required (Yes)",
      impact: "Strict on-campus residency rules out pure Public Cloud and favours Private or Hybrid Cloud.",
      deltas: { Public: -32, Private: 28, Hybrid: 22, Community: 4 },
    });
  } else {
    deployScores.Public += 10;
    deployReasons.push({
      factor: "Campus Data Residency",
      input: "No",
      impact: "No local residency restriction lets workloads leverage elastic Public Cloud capacity.",
      deltas: { Public: 10, Private: 0, Hybrid: 0, Community: 0 },
    });
  }

  // Rule B: Compliance sensitivity
  const compDelta = {
    low: { Public: 14, Private: -10, Hybrid: -4, Community: -6, note: "Low compliance maximizes Public Cloud agility and low CapEx." },
    medium: { Public: 8, Private: 2, Hybrid: 6, Community: 2, note: "SOC 2 / GDPR works smoothly on Public or Hybrid clouds." },
    high: { Public: -4, Private: 16, Hybrid: 14, Community: 14, note: "High compliance favours Private, Hybrid, or Community isolation." },
    strict: { Public: -18, Private: 26, Hybrid: 20, Community: 14, note: "Strict regulatory mandates favour Private or Hybrid architectures." },
  }[workload.complianceLevel] || { Public: 0, Private: 0, Hybrid: 0, Community: 0, note: "Standard compliance." };

  deployScores.Public += compDelta.Public;
  deployScores.Private += compDelta.Private;
  deployScores.Hybrid += compDelta.Hybrid;
  deployScores.Community += compDelta.Community;
  deployReasons.push({
    factor: "Compliance & Sensitivity",
    input: workload.complianceLevel.toUpperCase(),
    impact: compDelta.note,
    deltas: {
      Public: compDelta.Public,
      Private: compDelta.Private,
      Hybrid: compDelta.Hybrid,
      Community: compDelta.Community,
    },
  });

  // Rule C: Traffic elasticity derived from real 24h RPS curve
  if (swingRatio >= 2.5) {
    deployScores.Public += 10;
    deployScores.Hybrid += 8;
    deployScores.Private -= 8;
    deployReasons.push({
      factor: "24-Hour Traffic Variability",
      input: `${swingRatio.toFixed(1)}× swing`,
      impact: "Large peak-to-trough swings reward elastic Public or Hybrid burst capacity over fixed Private hardware.",
      deltas: { Public: 10, Private: -8, Hybrid: 8, Community: 0 },
    });
  } else if (peakRps > 0) {
    deployScores.Private += 6;
    deployReasons.push({
      factor: "24-Hour Traffic Variability",
      input: `${swingRatio.toFixed(1)}× swing`,
      impact: "Steady demand improves Private hardware utilisation and Reserved IaaS ROI.",
      deltas: { Public: 0, Private: 6, Hybrid: 0, Community: 0 },
    });
  }

  // Rule D: Legacy systems & shared consortium
  if (workload.hasLegacySystems) {
    deployScores.Hybrid += 24;
    deployScores.Private += 8;
    deployScores.Public -= 8;
    deployReasons.push({
      factor: "Legacy On-Premise Core",
      input: "Present",
      impact: "Connecting legacy systems with web frontends strongly favours Hybrid Cloud.",
      deltas: { Public: -8, Private: 8, Hybrid: 24, Community: 0 },
    });
  }

  if (workload.sharedConsortium) {
    deployScores.Community += 46;
    deployScores.Hybrid += 4;
    deployReasons.push({
      factor: "Shared Institution Consortium",
      input: "Yes",
      impact: "Multi-institution governance and shared compliance rules strongly favour Community Cloud.",
      deltas: { Public: 0, Private: 0, Hybrid: 4, Community: 46 },
    });
  } else if (["research", "government", "healthcare"].includes(workload.industry)) {
    deployScores.Community += 12;
    deployReasons.push({
      factor: "Sector Alignment",
      input: workload.industry,
      impact: "Sector-specific standards increase fit for Community Cloud infrastructure.",
      deltas: { Public: 0, Private: 0, Hybrid: 0, Community: 12 },
    });
  }

  const finalDeployScores = {
    Public: clampScore(deployScores.Public),
    Private: clampScore(deployScores.Private),
    Hybrid: clampScore(deployScores.Hybrid),
    Community: clampScore(deployScores.Community),
  };

  const deploymentRanking = Object.entries(finalDeployScores)
    .map(([key, score]) => ({ key, score, ...DEPLOYMENT_MODEL_INFO[key] }))
    .sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));

  const primaryService = serviceRanking[0];
  const altService = serviceRanking[1];
  const primaryDeploy = deploymentRanking[0];
  const altDeploy = deploymentRanking[1];

  const radarDimensions = [
    {
      dimension: "Control",
      IaaS: workload.osControlRequired ? 98 : 84,
      PaaS: workload.osControlRequired ? 40 : 65,
      SaaS: 20,
    },
    {
      dimension: "Launch Speed",
      IaaS: 45,
      PaaS: 88,
      SaaS: 96,
    },
    {
      dimension: "Ops Simplicity",
      IaaS: workload.teamSize >= 8 ? 55 : 32,
      PaaS: 82,
      SaaS: 96,
    },
    {
      dimension: "Customization",
      IaaS: 96,
      PaaS: 80,
      SaaS: workload.readyToUsePreferred ? 55 : 30,
    },
    {
      dimension: "Elasticity",
      IaaS: 85,
      PaaS: 92,
      SaaS: 95,
    },
    {
      dimension: "Budget Fit",
      IaaS: finalServiceScores.IaaS,
      PaaS: finalServiceScores.PaaS,
      SaaS: finalServiceScores.SaaS,
    },
  ];

  return {
    recommendedServiceModel: primaryService.key,
    recommendedDeploymentModel: primaryDeploy.key,
    alternativeServiceModel: altService.key,
    alternativeDeploymentModel: altDeploy.key,
    serviceConfidenceMargin: primaryService.score - altService.score,
    deploymentConfidenceMargin: primaryDeploy.score - altDeploy.score,
    primary: {
      serviceModel: primaryService,
      deploymentModel: primaryDeploy,
    },
    alternative: {
      serviceModel: altService,
      deploymentModel: altDeploy,
    },
    serviceScores: finalServiceScores,
    deploymentScores: finalDeployScores,
    serviceRanking,
    deploymentRanking,
    radarDimensions,
    serviceReasons,
    deploymentReasons: deployReasons,
    summary: `For "${workload.name}", CloudWise recommends ${primaryService.key} on a ${primaryDeploy.key} Cloud (Alternative: ${altService.key} on ${altDeploy.key} Cloud). ${primaryService.key} leads ${altService.key} by ${primaryService.score - altService.score} pts, and ${primaryDeploy.key} leads ${altDeploy.key} by ${primaryDeploy.score - altDeploy.score} pts under deterministic rule-based scoring.`,
  };
}
