import { NextResponse } from "next/server";
import { DatabaseNotConfiguredError, isDatabaseConfigured } from "@/lib/db/client";
import { createScenario, getPricingSettings, listScenarios } from "@/lib/db/scenariosRepo";
import { evaluateWorkload } from "@/lib/engine/evaluator";
import { validateWorkloadPayload } from "@/lib/validation/workloadSchema";

export async function GET(request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        scenarios: [],
        error: "Neon PostgreSQL is not configured. Add DATABASE_URL to .env.local to load saved scenarios.",
      },
      { status: 200 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("q") || "";
    const serviceModel = searchParams.get("serviceModel") || "";
    const scenarios = await listScenarios({ search, serviceModel });
    return NextResponse.json({ configured: true, scenarios });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load scenarios", message: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const validation = validateWorkloadPayload(body.workload ?? {});
    if (!validation.valid) {
      return NextResponse.json(
        { error: "Invalid workload payload", details: validation.errors },
        { status: 400 }
      );
    }

    let pricingOverrides = body.pricingOverrides || {};
    if (!body.pricingOverrides && isDatabaseConfigured()) {
      try {
        const stored = await getPricingSettings();
        pricingOverrides = stored.config;
      } catch {
        // Use defaults if settings query fails.
      }
    }

    const evaluation = evaluateWorkload(validation.data, pricingOverrides);
    const scenario = await createScenario({
      name: body.name || validation.data.name,
      description: body.description || "",
      tags: body.tags || [],
      evaluation,
    });

    return NextResponse.json({ scenario }, { status: 201 });
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: error.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Failed to save scenario", message: error.message },
      { status: 500 }
    );
  }
}
