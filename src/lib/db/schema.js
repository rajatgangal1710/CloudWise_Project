import { getSql } from "./client.js";

let ensuredOnce = false;

/**
 * Ensures the normalized 5-table Neon PostgreSQL schema exists:
 *  - scenarios (parent)
 *  - workload_inputs (1:1 FK -> scenarios)
 *  - cost_estimates (1:1 FK -> scenarios)
 *  - scaling_simulations (1:1 FK -> scenarios)
 *  - app_settings
 */
export async function ensureSchema() {
  const sql = getSql();

  await sql`CREATE EXTENSION IF NOT EXISTS pgcrypto`;

  await sql`
    CREATE TABLE IF NOT EXISTS scenarios (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(120) NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      industry VARCHAR(50) NOT NULL DEFAULT 'technology',
      workload_type VARCHAR(50) NOT NULL DEFAULT 'web-app',
      region VARCHAR(40) NOT NULL DEFAULT 'ap-south',
      recommended_service_model VARCHAR(20) NOT NULL,
      recommended_deployment_model VARCHAR(30) NOT NULL,
      alternative_service_model VARCHAR(20) NOT NULL DEFAULT '',
      alternative_deployment_model VARCHAR(30) NOT NULL DEFAULT '',
      estimated_monthly_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
      elastic_monthly_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
      fixed_monthly_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
      savings_pct NUMERIC(6, 2) NOT NULL DEFAULT 0,
      sla_breach_hours INTEGER NOT NULL DEFAULT 0,
      tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // Safe additive column migrations for any pre-existing v1 table
  await sql`ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS alternative_service_model VARCHAR(20) NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS alternative_deployment_model VARCHAR(30) NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS sla_breach_hours INTEGER NOT NULL DEFAULT 0`;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
    ON scenarios (created_at DESC)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS workload_inputs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      scenario_id UUID NOT NULL UNIQUE REFERENCES scenarios(id) ON DELETE CASCADE,
      users INTEGER NOT NULL,
      workload_type VARCHAR(50) NOT NULL,
      industry VARCHAR(50) NOT NULL DEFAULT 'technology',
      hourly_traffic JSONB NOT NULL,
      storage_gb NUMERIC(12, 2) NOT NULL DEFAULT 0,
      bandwidth_gb NUMERIC(12, 2) NOT NULL DEFAULT 0,
      os_control_required BOOLEAN NOT NULL DEFAULT FALSE,
      data_on_campus BOOLEAN NOT NULL DEFAULT FALSE,
      managed_preferred BOOLEAN NOT NULL DEFAULT FALSE,
      ready_to_use_preferred BOOLEAN NOT NULL DEFAULT FALSE,
      has_legacy_systems BOOLEAN NOT NULL DEFAULT FALSE,
      shared_consortium BOOLEAN NOT NULL DEFAULT FALSE,
      vm_tier VARCHAR(20) NOT NULL DEFAULT 'auto',
      team_size INTEGER NOT NULL DEFAULT 1,
      compliance_level VARCHAR(20) NOT NULL DEFAULT 'medium',
      monthly_budget NUMERIC(12, 2) NOT NULL DEFAULT 0,
      raw_input JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS cost_estimates (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      scenario_id UUID NOT NULL UNIQUE REFERENCES scenarios(id) ON DELETE CASCADE,
      currency VARCHAR(10) NOT NULL DEFAULT 'INR',
      billing_period_hours INTEGER NOT NULL DEFAULT 720,
      iaas_on_demand_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
      iaas_reserved_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
      paas_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
      saas_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
      on_premise_total NUMERIC(12, 2) NOT NULL DEFAULT 0,
      on_premise_one_time NUMERIC(12, 2) NOT NULL DEFAULT 0,
      lowest_option_label VARCHAR(80) NOT NULL DEFAULT '',
      lowest_option_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
      breakdown_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS scaling_simulations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      scenario_id UUID NOT NULL UNIQUE REFERENCES scenarios(id) ON DELETE CASCADE,
      vm_tier_name VARCHAR(60) NOT NULL,
      target_utilization_pct NUMERIC(5, 2) NOT NULL DEFAULT 70,
      scale_up_delay_hours INTEGER NOT NULL DEFAULT 1,
      fixed_instances INTEGER NOT NULL DEFAULT 1,
      fixed_monthly_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
      elastic_monthly_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
      monthly_savings NUMERIC(12, 2) NOT NULL DEFAULT 0,
      savings_pct NUMERIC(6, 2) NOT NULL DEFAULT 0,
      over_provisioning_waste_pct NUMERIC(6, 2) NOT NULL DEFAULT 0,
      sla_breach_hours INTEGER NOT NULL DEFAULT 0,
      sla_compliance_pct NUMERIC(6, 2) NOT NULL DEFAULT 100,
      simulation_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS app_settings (
      key VARCHAR(64) PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  ensuredOnce = true;
  return true;
}

export async function ensureSchemaIfNeeded() {
  if (!ensuredOnce) {
    await ensureSchema();
  }
}
