import { NextResponse } from "next/server";
import { simulateScaling } from "@/lib/engine/scalingEngine";
import { validateWorkloadPayload } from "@/lib/validation/workloadSchema";

export async function POST(request) {
  try {
    const body = await request.json();
    const validation = validateWorkloadPayload(body.workload ?? body);

    if (!validation.valid) {
      return NextResponse.json(
        { error: "Invalid simulation parameters", details: validation.errors },
        { status: 400 }
      );
    }

    const simulation = simulateScaling(validation.data, body.pricingOverrides || {});
    return NextResponse.json(
      {
        generatedAt: new Date().toISOString(),
        workload: validation.data,
        simulation,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to run scaling simulation", message: error.message },
      { status: 400 }
    );
  }
}
