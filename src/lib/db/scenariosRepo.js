import { getSql } from "./client.js";
import { ensureSchemaIfNeeded } from "./schema.js";
import { DEFAULT_PRICING_CONFIG } from "../engine/constants.js";
import { evaluateRecommendations } from "../engine/advisorEngine.js";

function mapJoinedScenario(row) {
  const workloadInput = row.raw_input || row.workload_input || {};
  const costs = row.breakdown_json || null;
  const scaling = row.simulation_json || null;

  let advisor = null;
  if (workloadInput && typeof workloadInput === "object" && workloadInput.users) {
    advisor = evaluateRecommendations(workloadInput);
  }

  return {
    id: row.id,
    name: row.name,
    description: row.description || "",
    industry: row.industry,
    workloadType: row.workload_type,
    region: row.region,
    recommendedServiceModel: row.recommended_service_model,
    recommendedDeploymentModel: row.recommended_deployment_model,
    alternativeServiceModel: row.alternative_service_model || advisor?.alternativeServiceModel || "",
    alternativeDeploymentModel: row.alternative_deployment_model || advisor?.alternativeDeploymentModel || "",
    estimatedMonthlyCost: Number(row.estimated_monthly_cost),
    elasticMonthlyCost: Number(row.elastic_monthly_cost),
    fixedMonthlyCost: Number(row.fixed_monthly_cost),
    savingsPct: Number(row.savings_pct),
    slaBreachHours: Number(row.sla_breach_hours ?? scaling?.metrics?.slaBreaches ?? 0),
    tags: Array.isArray(row.tags) ? row.tags : [],
    workloadInput,
    costEstimate: costs,
    scalingSimulation: scaling,
    evaluationSnapshot: {
      workload: workloadInput,
      advisor,
      costs,
      scaling,
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getOptionTotal(costs, optionId) {
  return costs?.allOptions?.find((o) => o.id === optionId)?.total ?? 0;
}

export async function listScenarios({ search = "", serviceModel = "" } = {}) {
  await ensureSchemaIfNeeded();
  const sql = getSql();
  const trimmed = search.trim().toLowerCase();

  const rows = await sql`
    SELECT
      s.*,
      wi.raw_input,
      ce.breakdown_json,
      ss.simulation_json
    FROM scenarios s
    LEFT JOIN workload_inputs wi ON wi.scenario_id = s.id
    LEFT JOIN cost_estimates ce ON ce.scenario_id = s.id
    LEFT JOIN scaling_simulations ss ON ss.scenario_id = s.id
    WHERE (${trimmed === ""} OR LOWER(s.name) LIKE ${`%${trimmed}%`} OR LOWER(s.description) LIKE ${`%${trimmed}%`} OR LOWER(s.industry) LIKE ${`%${trimmed}%`})
      AND (${serviceModel === ""} OR s.recommended_service_model = ${serviceModel})
    ORDER BY s.created_at DESC
  `;

  return rows.map(mapJoinedScenario);
}

export async function getScenarioById(id) {
  await ensureSchemaIfNeeded();
  const sql = getSql();
  const rows = await sql`
    SELECT
      s.*,
      wi.raw_input,
      ce.breakdown_json,
      ss.simulation_json
    FROM scenarios s
    LEFT JOIN workload_inputs wi ON wi.scenario_id = s.id
    LEFT JOIN cost_estimates ce ON ce.scenario_id = s.id
    LEFT JOIN scaling_simulations ss ON ss.scenario_id = s.id
    WHERE s.id = ${id}::uuid
    LIMIT 1
  `;
  return rows[0] ? mapJoinedScenario(rows[0]) : null;
}

export async function createScenario({ name, description = "", tags = [], evaluation }) {
  await ensureSchemaIfNeeded();
  const sql = getSql();

  const { workload, advisor, costs, scaling } = evaluation;
  const recommendedServiceModel = advisor.recommendedServiceModel;
  const recommendedDeploymentModel = advisor.recommendedDeploymentModel;
  const selectedServiceCost =
    costs.serviceModels.find((s) => s.model === recommendedServiceModel)?.total ??
    costs.lowestServiceCost;

  const cleanTags = Array.isArray(tags)
    ? tags.map((t) => String(t).trim().slice(0, 30)).filter(Boolean).slice(0, 8)
    : [];

  // 1. Insert parent scenario
  const inserted = await sql`
    INSERT INTO scenarios (
      name,
      description,
      industry,
      workload_type,
      region,
      recommended_service_model,
      recommended_deployment_model,
      alternative_service_model,
      alternative_deployment_model,
      estimated_monthly_cost,
      elastic_monthly_cost,
      fixed_monthly_cost,
      savings_pct,
      sla_breach_hours,
      tags
    )
    VALUES (
      ${String(name || workload.name).trim().slice(0, 120)},
      ${String(description || "").trim().slice(0, 500)},
      ${workload.industry},
      ${workload.workloadType},
      ${workload.region},
      ${recommendedServiceModel},
      ${recommendedDeploymentModel},
      ${advisor.alternativeServiceModel || ""},
      ${advisor.alternativeDeploymentModel || ""},
      ${selectedServiceCost},
      ${scaling.metrics.monthlyElasticCost},
      ${scaling.metrics.monthlyFixedCost},
      ${scaling.metrics.savingsPct},
      ${scaling.metrics.slaBreaches ?? 0},
      ${cleanTags}::text[]
    )
    RETURNING id
  `;

  const scenarioId = inserted[0].id;

  try {
    // 2. Insert normalized workload_inputs
    await sql`
      INSERT INTO workload_inputs (
        scenario_id,
        users,
        workload_type,
        industry,
        hourly_traffic,
        storage_gb,
        bandwidth_gb,
        os_control_required,
        data_on_campus,
        managed_preferred,
        ready_to_use_preferred,
        has_legacy_systems,
        shared_consortium,
        vm_tier,
        team_size,
        compliance_level,
        monthly_budget,
        raw_input
      )
      VALUES (
        ${scenarioId}::uuid,
        ${workload.users},
        ${workload.workloadType},
        ${workload.industry},
        ${JSON.stringify(workload.hourlyTraffic)}::jsonb,
        ${workload.storageGb},
        ${workload.bandwidthGb},
        ${Boolean(workload.osControlRequired)},
        ${Boolean(workload.dataOnCampus)},
        ${Boolean(workload.managedPreferred)},
        ${Boolean(workload.readyToUsePreferred)},
        ${Boolean(workload.hasLegacySystems)},
        ${Boolean(workload.sharedConsortium)},
        ${workload.vmTier || "auto"},
        ${workload.teamSize},
        ${workload.complianceLevel},
        ${workload.monthlyBudget},
        ${JSON.stringify(workload)}::jsonb
      )
    `;

    // 3. Insert normalized cost_estimates
    await sql`
      INSERT INTO cost_estimates (
        scenario_id,
        currency,
        billing_period_hours,
        iaas_on_demand_total,
        iaas_reserved_total,
        paas_total,
        saas_total,
        on_premise_total,
        on_premise_one_time,
        lowest_option_label,
        lowest_option_cost,
        breakdown_json
      )
      VALUES (
        ${scenarioId}::uuid,
        ${costs.currency || "INR"},
        ${costs.billingPeriodHours || 720},
        ${getOptionTotal(costs, "iaas-on-demand")},
        ${getOptionTotal(costs, "iaas-reserved")},
        ${getOptionTotal(costs, "paas")},
        ${getOptionTotal(costs, "saas")},
        ${getOptionTotal(costs, "on-premise")},
        ${costs.onPremOneTimeHardware || 0},
        ${costs.lowestOptionLabel || ""},
        ${costs.lowestOptionCost || 0},
        ${JSON.stringify(costs)}::jsonb
      )
    `;

    // 4. Insert normalized scaling_simulations
    await sql`
      INSERT INTO scaling_simulations (
        scenario_id,
        vm_tier_name,
        target_utilization_pct,
        scale_up_delay_hours,
        fixed_instances,
        fixed_monthly_cost,
        elastic_monthly_cost,
        monthly_savings,
        savings_pct,
        over_provisioning_waste_pct,
        sla_breach_hours,
        sla_compliance_pct,
        simulation_json
      )
      VALUES (
        ${scenarioId}::uuid,
        ${scaling.vmTier?.name || "IaaS VM"},
        ${scaling.targetUtilizationPct || 70},
        ${scaling.scaleUpDelayHours || 1},
        ${scaling.fixedInstances || 1},
        ${scaling.metrics.monthlyFixedCost},
        ${scaling.metrics.monthlyElasticCost},
        ${scaling.metrics.monthlySavings},
        ${scaling.metrics.savingsPct},
        ${scaling.metrics.overProvisioningWastePct || 0},
        ${scaling.metrics.slaBreaches || 0},
        ${scaling.metrics.slaCompliancePct ?? 100},
        ${JSON.stringify(scaling)}::jsonb
      )
    `;
  } catch (error) {
    // Cleanup parent row if any child insert fails (cascade deletes partial children)
    await sql`DELETE FROM scenarios WHERE id = ${scenarioId}::uuid`;
    throw error;
  }

  return getScenarioById(scenarioId);
}

/**
 * Updates metadata AND optionally recalculates all normalized child tables
 * when a new workload evaluation is passed (PUT /api/scenarios/[id]).
 */
export async function updateScenario(id, { name, description, tags, evaluation }) {
  await ensureSchemaIfNeeded();
  const sql = getSql();
  const existing = await getScenarioById(id);
  if (!existing) return null;

  const nextName = name !== undefined ? String(name).trim().slice(0, 120) : existing.name;
  const nextDesc = description !== undefined ? String(description).trim().slice(0, 500) : existing.description;
  const nextTags =
    tags !== undefined && Array.isArray(tags)
      ? tags.map((t) => String(t).trim().slice(0, 30)).filter(Boolean).slice(0, 8)
      : existing.tags;

  if (!evaluation) {
    await sql`
      UPDATE scenarios
      SET
        name = ${nextName},
        description = ${nextDesc},
        tags = ${nextTags}::text[],
        updated_at = NOW()
      WHERE id = ${id}::uuid
    `;
    return getScenarioById(id);
  }

  const { workload, advisor, costs, scaling } = evaluation;
  const selectedServiceCost =
    costs.serviceModels.find((s) => s.model === advisor.recommendedServiceModel)?.total ??
    costs.lowestServiceCost;

  await sql`
    UPDATE scenarios
    SET
      name = ${nextName},
      description = ${nextDesc},
      industry = ${workload.industry},
      workload_type = ${workload.workloadType},
      region = ${workload.region},
      recommended_service_model = ${advisor.recommendedServiceModel},
      recommended_deployment_model = ${advisor.recommendedDeploymentModel},
      alternative_service_model = ${advisor.alternativeServiceModel || ""},
      alternative_deployment_model = ${advisor.alternativeDeploymentModel || ""},
      estimated_monthly_cost = ${selectedServiceCost},
      elastic_monthly_cost = ${scaling.metrics.monthlyElasticCost},
      fixed_monthly_cost = ${scaling.metrics.monthlyFixedCost},
      savings_pct = ${scaling.metrics.savingsPct},
      sla_breach_hours = ${scaling.metrics.slaBreaches ?? 0},
      tags = ${nextTags}::text[],
      updated_at = NOW()
    WHERE id = ${id}::uuid
  `;

  await sql`
    INSERT INTO workload_inputs (
      scenario_id, users, workload_type, industry, hourly_traffic, storage_gb, bandwidth_gb,
      os_control_required, data_on_campus, managed_preferred, ready_to_use_preferred,
      has_legacy_systems, shared_consortium, vm_tier, team_size, compliance_level,
      monthly_budget, raw_input, updated_at
    )
    VALUES (
      ${id}::uuid, ${workload.users}, ${workload.workloadType}, ${workload.industry},
      ${JSON.stringify(workload.hourlyTraffic)}::jsonb, ${workload.storageGb}, ${workload.bandwidthGb},
      ${Boolean(workload.osControlRequired)}, ${Boolean(workload.dataOnCampus)},
      ${Boolean(workload.managedPreferred)}, ${Boolean(workload.readyToUsePreferred)},
      ${Boolean(workload.hasLegacySystems)}, ${Boolean(workload.sharedConsortium)},
      ${workload.vmTier || "auto"}, ${workload.teamSize}, ${workload.complianceLevel},
      ${workload.monthlyBudget}, ${JSON.stringify(workload)}::jsonb, NOW()
    )
    ON CONFLICT (scenario_id) DO UPDATE SET
      users = EXCLUDED.users,
      workload_type = EXCLUDED.workload_type,
      industry = EXCLUDED.industry,
      hourly_traffic = EXCLUDED.hourly_traffic,
      storage_gb = EXCLUDED.storage_gb,
      bandwidth_gb = EXCLUDED.bandwidth_gb,
      os_control_required = EXCLUDED.os_control_required,
      data_on_campus = EXCLUDED.data_on_campus,
      managed_preferred = EXCLUDED.managed_preferred,
      ready_to_use_preferred = EXCLUDED.ready_to_use_preferred,
      has_legacy_systems = EXCLUDED.has_legacy_systems,
      shared_consortium = EXCLUDED.shared_consortium,
      vm_tier = EXCLUDED.vm_tier,
      team_size = EXCLUDED.team_size,
      compliance_level = EXCLUDED.compliance_level,
      monthly_budget = EXCLUDED.monthly_budget,
      raw_input = EXCLUDED.raw_input,
      updated_at = NOW()
  `;

  await sql`
    INSERT INTO cost_estimates (
      scenario_id, currency, billing_period_hours, iaas_on_demand_total, iaas_reserved_total,
      paas_total, saas_total, on_premise_total, on_premise_one_time,
      lowest_option_label, lowest_option_cost, breakdown_json, updated_at
    )
    VALUES (
      ${id}::uuid, ${costs.currency || "INR"}, ${costs.billingPeriodHours || 720},
      ${getOptionTotal(costs, "iaas-on-demand")}, ${getOptionTotal(costs, "iaas-reserved")},
      ${getOptionTotal(costs, "paas")}, ${getOptionTotal(costs, "saas")},
      ${getOptionTotal(costs, "on-premise")}, ${costs.onPremOneTimeHardware || 0},
      ${costs.lowestOptionLabel || ""}, ${costs.lowestOptionCost || 0},
      ${JSON.stringify(costs)}::jsonb, NOW()
    )
    ON CONFLICT (scenario_id) DO UPDATE SET
      currency = EXCLUDED.currency,
      billing_period_hours = EXCLUDED.billing_period_hours,
      iaas_on_demand_total = EXCLUDED.iaas_on_demand_total,
      iaas_reserved_total = EXCLUDED.iaas_reserved_total,
      paas_total = EXCLUDED.paas_total,
      saas_total = EXCLUDED.saas_total,
      on_premise_total = EXCLUDED.on_premise_total,
      on_premise_one_time = EXCLUDED.on_premise_one_time,
      lowest_option_label = EXCLUDED.lowest_option_label,
      lowest_option_cost = EXCLUDED.lowest_option_cost,
      breakdown_json = EXCLUDED.breakdown_json,
      updated_at = NOW()
  `;

  await sql`
    INSERT INTO scaling_simulations (
      scenario_id, vm_tier_name, target_utilization_pct, scale_up_delay_hours,
      fixed_instances, fixed_monthly_cost, elastic_monthly_cost, monthly_savings,
      savings_pct, over_provisioning_waste_pct, sla_breach_hours, sla_compliance_pct,
      simulation_json, updated_at
    )
    VALUES (
      ${id}::uuid, ${scaling.vmTier?.name || "IaaS VM"}, ${scaling.targetUtilizationPct || 70},
      ${scaling.scaleUpDelayHours || 1}, ${scaling.fixedInstances || 1},
      ${scaling.metrics.monthlyFixedCost}, ${scaling.metrics.monthlyElasticCost},
      ${scaling.metrics.monthlySavings}, ${scaling.metrics.savingsPct},
      ${scaling.metrics.overProvisioningWastePct || 0}, ${scaling.metrics.slaBreaches || 0},
      ${scaling.metrics.slaCompliancePct ?? 100}, ${JSON.stringify(scaling)}::jsonb, NOW()
    )
    ON CONFLICT (scenario_id) DO UPDATE SET
      vm_tier_name = EXCLUDED.vm_tier_name,
      target_utilization_pct = EXCLUDED.target_utilization_pct,
      scale_up_delay_hours = EXCLUDED.scale_up_delay_hours,
      fixed_instances = EXCLUDED.fixed_instances,
      fixed_monthly_cost = EXCLUDED.fixed_monthly_cost,
      elastic_monthly_cost = EXCLUDED.elastic_monthly_cost,
      monthly_savings = EXCLUDED.monthly_savings,
      savings_pct = EXCLUDED.savings_pct,
      over_provisioning_waste_pct = EXCLUDED.over_provisioning_waste_pct,
      sla_breach_hours = EXCLUDED.sla_breach_hours,
      sla_compliance_pct = EXCLUDED.sla_compliance_pct,
      simulation_json = EXCLUDED.simulation_json,
      updated_at = NOW()
  `;

  return getScenarioById(id);
}

export async function deleteScenario(id) {
  await ensureSchemaIfNeeded();
  const sql = getSql();
  const rows = await sql`
    DELETE FROM scenarios
    WHERE id = ${id}::uuid
    RETURNING id
  `;
  return rows.length > 0;
}

export async function getPricingSettings() {
  await ensureSchemaIfNeeded();
  const sql = getSql();
  const rows = await sql`
    SELECT value, updated_at
    FROM app_settings
    WHERE key = 'pricing_config'
    LIMIT 1
  `;
  if (!rows[0]) {
    return { config: DEFAULT_PRICING_CONFIG, updatedAt: null };
  }
  return {
    config: { ...DEFAULT_PRICING_CONFIG, ...rows[0].value },
    updatedAt: rows[0].updated_at,
  };
}

export async function savePricingSettings(partialConfig) {
  await ensureSchemaIfNeeded();
  const sql = getSql();
  const merged = { ...DEFAULT_PRICING_CONFIG, ...partialConfig };
  const rows = await sql`
    INSERT INTO app_settings (key, value, updated_at)
    VALUES ('pricing_config', ${JSON.stringify(merged)}::jsonb, NOW())
    ON CONFLICT (key)
    DO UPDATE SET
      value = EXCLUDED.value,
      updated_at = NOW()
    RETURNING value, updated_at
  `;
  return {
    config: { ...DEFAULT_PRICING_CONFIG, ...rows[0].value },
    updatedAt: rows[0].updated_at,
  };
}
