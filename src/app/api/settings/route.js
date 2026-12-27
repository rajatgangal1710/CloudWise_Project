import { NextResponse } from "next/server";
import { isDatabaseConfigured, DatabaseNotConfiguredError } from "@/lib/db/client";
import { getPricingSettings, savePricingSettings } from "@/lib/db/scenariosRepo";
import { DEFAULT_PRICING_CONFIG } from "@/lib/engine/constants";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      source: "defaults",
      persisted: false,
      config: DEFAULT_PRICING_CONFIG,
      updatedAt: null,
      message: "Neon DATABASE_URL not configured; serving default pricing assumptions.",
    });
  }

  try {
    const data = await getPricingSettings();
    return NextResponse.json({
      source: "neon-postgres",
      persisted: true,
      ...data,
    });
  } catch (error) {
    return NextResponse.json(
      {
        source: "defaults",
        persisted: false,
        config: DEFAULT_PRICING_CONFIG,
        error: error.message,
      },
      { status: 200 }
    );
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    const numericKeys = [
      "iaasSmallHourly",
      "iaasMediumHourly",
      "iaasLargeHourly",
      "reservedMultiplier",
      "paasHourly",
      "saasPerUserMonth",
      "onPremHardwareCost",
      "onPremUpkeepMonthly",
      "onPremAmortizationMonths",
      "storagePerGbMonth",
      "dataTransferPerGb",
      "targetUtilization",
      "scaleUpDelayHours",
      "exchangeRate",
    ];

    const sanitized = {};
    if (body.currency && ["USD", "EUR", "INR", "GBP"].includes(body.currency)) {
      sanitized.currency = body.currency;
    }
    for (const key of numericKeys) {
      if (body[key] !== undefined) {
        const val = Number(body[key]);
        if (Number.isFinite(val) && val >= 0) {
          sanitized[key] = val;
        }
      }
    }

    const saved = await savePricingSettings(sanitized);
    return NextResponse.json({ persisted: true, source: "neon-postgres", ...saved });
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return NextResponse.json(
        { error: error.message, code: "DB_NOT_CONFIGURED" },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Failed to save settings", message: error.message },
      { status: 500 }
    );
  }
}
