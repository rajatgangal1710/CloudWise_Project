import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/db/client";

export async function GET() {
  const database = await checkDatabaseHealth();
  return NextResponse.json({
    status: "ok",
    service: "CloudWise API",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    database,
  });
}
