import { NextResponse } from "next/server";
import { DatabaseNotConfiguredError, isDatabaseConfigured } from "@/lib/db/client";
import {
  deleteScenario,
  getPricingSettings,
  getScenarioById,
  updateScenario,
} from "@/lib/db/scenariosRepo";
import { evaluateWorkload } from "@/lib/engine/evaluator";
import { validateWorkloadPayload } from "@/lib/validation/workloadSchema";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function invalidIdResponse() {
  return NextResponse.json({ error: "Invalid scenario ID format (UUID expected)." }, { status: 400 });
}

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) return invalidIdResponse();

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return NextResponse.json({ scenario });
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: error.message, code: "DB_NOT_CONFIGURED" }, { status: 503 });
    }
    return NextResponse.json({ error: "Failed to load scenario." }, { status: 500 });
  }
}

async function handleUpdate(request, { params }) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) return invalidIdResponse();

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  try {
    let evaluation = undefined;
    if (body.workload !== undefined) {
      const validation = validateWorkloadPayload(body.workload);
      if (!validation.valid) {
        return NextResponse.json(
          { error: "Invalid workload parameters", details: validation.errors },
          { status: 400 }
        );
      }
      let pricingOverrides = body.pricingOverrides || {};
      if (!body.pricingOverrides && isDatabaseConfigured()) {
        try {
          const stored = await getPricingSettings();
          pricingOverrides = stored.config;
        } catch {
          // Use defaults
        }
      }
      evaluation = evaluateWorkload(validation.data, pricingOverrides);
    }

    const updated = await updateScenario(id, {
      name: body.name,
      description: body.description,
      tags: body.tags,
      evaluation,
    });

    if (!updated) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return NextResponse.json({ scenario: updated });
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: error.message, code: "DB_NOT_CONFIGURED" }, { status: 503 });
    }
    return NextResponse.json({ error: "Failed to update scenario." }, { status: 500 });
  }
}

export async function PUT(request, context) {
  return handleUpdate(request, context);
}

export async function PATCH(request, context) {
  return handleUpdate(request, context);
}

export async function DELETE(_request, { params }) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) return invalidIdResponse();

  try {
    const deleted = await deleteScenario(id);
    if (!deleted) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: error.message, code: "DB_NOT_CONFIGURED" }, { status: 503 });
    }
    return NextResponse.json({ error: "Failed to delete scenario." }, { status: 500 });
  }
}
