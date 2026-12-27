import { neon } from "@neondatabase/serverless";

export const REQUIRED_TABLES = [
  "scenarios",
  "workload_inputs",
  "cost_estimates",
  "scaling_simulations",
  "app_settings",
];

export class DatabaseNotConfiguredError extends Error {
  constructor(
    message = "Neon PostgreSQL is not configured. Add DATABASE_URL to .env.local and run `npm run db:init`."
  ) {
    super(message);
    this.name = "DatabaseNotConfiguredError";
    this.statusCode = 503;
  }
}

export function isDatabaseConfigured() {
  const url = process.env.DATABASE_URL;
  return Boolean(
    url &&
      url.startsWith("postgres") &&
      !url.includes("USER:PASSWORD@HOST")
  );
}

let cachedClient = null;
let cachedUrl = null;

export function getSql() {
  if (!isDatabaseConfigured()) {
    throw new DatabaseNotConfiguredError();
  }
  const url = process.env.DATABASE_URL;
  if (!cachedClient || cachedUrl !== url) {
    cachedClient = neon(url);
    cachedUrl = url;
  }
  return cachedClient;
}

export async function checkDatabaseHealth() {
  if (!isDatabaseConfigured()) {
    return {
      configured: false,
      connected: false,
      schemaReady: false,
      requiredTables: REQUIRED_TABLES,
      tables: [],
      message: "DATABASE_URL is not configured yet. Add your Neon connection string to .env.local.",
    };
  }

  try {
    const sql = getSql();
    await sql`SELECT 1 AS ok`;
    const rows = await sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name = ANY(${REQUIRED_TABLES}::text[])
    `;
    const tables = rows.map((t) => t.table_name);
    const missing = REQUIRED_TABLES.filter((t) => !tables.includes(t));
    const schemaReady = missing.length === 0;
    return {
      configured: true,
      connected: true,
      schemaReady,
      requiredTables: REQUIRED_TABLES,
      tables,
      missingTables: missing,
      message: schemaReady
        ? "Connected to Neon PostgreSQL; all 5 normalized tables are ready."
        : `Connected to Neon PostgreSQL, missing tables: ${missing.join(", ")}. Run \`npm run db:init\`.`,
    };
  } catch (error) {
    return {
      configured: true,
      connected: false,
      schemaReady: false,
      requiredTables: REQUIRED_TABLES,
      tables: [],
      message: "Failed to connect to Neon PostgreSQL.",
      errorCode: error?.code || "CONNECTION_ERROR",
    };
  }
}
