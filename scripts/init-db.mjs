import "dotenv/config";
import { readFileSync } from "fs";
import { resolve } from "path";
import { ensureSchema } from "../src/lib/db/schema.js";

// Load .env.local for local CLI usage without leaking secrets
try {
  const envLocal = readFileSync(resolve(process.cwd(), ".env.local"), "utf8");
  for (const line of envLocal.split(/\r?\n/)) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const val = match[2].trim().replace(/^["']|["']$/g, "");
      if (!process.env[key]) process.env[key] = val;
    }
  }
} catch {
  // .env.local optional if DATABASE_URL is already set in environment.
}

const url = process.env.DATABASE_URL;
if (!url || !url.startsWith("postgres") || url.includes("USER:PASSWORD@HOST")) {
  console.error(
    "ERROR: DATABASE_URL is not configured. Copy .env.example to .env.local and add your Neon PostgreSQL connection string."
  );
  process.exit(1);
}

ensureSchema()
  .then(() => {
    console.log(
      "Schema ready: verified tables `scenarios`, `workload_inputs`, `cost_estimates`, `scaling_simulations`, and `app_settings`."
    );
  })
  .catch((err) => {
    console.error("Schema initialization failed:", err.message);
    process.exit(1);
  });
