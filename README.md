# CloudWise — Cloud Service Model & Cost Advisor

**Cloud Hackathon 2026 · Problem 2**

CloudWise is a full-stack cloud advisory platform built with **Next.js 15 (App Router, JavaScript)**, **React 19**, **Tailwind CSS v4**, **Recharts**, **Lucide React**, and **Neon PostgreSQL**. It evaluates workloads deterministically, recommends primary & alternative cloud service and deployment models, compares all 5 ABES Cloud INR pricing options, simulates 24-hour elastic scaling with a **1-hour provisioning delay**, runs break-even and mixed-instance optimization analysis, exports executive PDF reports, and persists normalized scenarios in PostgreSQL.

---

## Features

- **Dashboard (`/`)** — 6 executive KPIs + 4 Recharts visualizations (Cloud Cost Comparison, Hourly Traffic, Resource Utilisation, Elastic Scaling Overview).
- **Workload Advisor (`/advisor`)** — 5 templates (`College ERP`, `Food Delivery`, `E-commerce`, `Educational Platform`, `Custom Workload`), editable 24-hour RPS curve, `0 GB+` storage & data transfer, OS-level control / on-campus residency / managed / ready-to-use toggles, Primary & Alternative recommendations with point deltas.
- **Cost Comparison (`/cost-comparison`)** — All 5 ABES Cloud (INR, 720h/mo) options: On-Demand IaaS, Reserved IaaS (40% off), PaaS, SaaS (per-user), and On-Premise (`₹2,40,000 / 36 + ₹3,000/mo` upkeep). Includes **Break-Even Analysis**, **Mixed Reserved + On-Demand Strategy**, and **Export PDF**.
- **Scaling Simulator (`/scaling-simulator`)** — Real 24-hour simulator at **70% target utilisation**, minimum 1 instance, **1-hour scale-up delay**, SLA breach detection, over-provisioning waste `%`, and per-hour scaling actions.
- **Saved Scenarios (`/scenarios` & `/scenarios/[id]`)** — Full CRUD persisted across 4 normalized PostgreSQL tables with searchable table, Details modal, Edit modal (`PUT`), Delete, and unique shareable URLs (`/scenarios/<uuid>`).
- **Compare Scenarios (`/compare`)** — Side-by-side matrix & overlaid utilization charts for any two saved workloads.
- **How It Works (`/how-it-works`)** — IaaS/PaaS/SaaS, deployment models, ABES rate card formulas, 1-hour scaling algorithm, recommendation rules, and REST API list.
- **Settings (`/settings`)** — Live DB schema diagnostics, INR/USD/EUR/GBP display switch, customizable rate card, and project metadata.

---

## ABES Cloud Rate Card (INR · 30 Days = 720 Hours)

| Resource | Rate | Capacity |
|----------|------|----------|
| IaaS Small VM | ₹4/hour | 100 RPS |
| IaaS Medium VM | ₹8/hour | 200 RPS |
| IaaS Large VM | ₹16/hour | 400 RPS |
| Reserved IaaS | 40% discount (`× 0.60`) | 720 hrs/month |
| PaaS Instance | ₹6/hour | 150 RPS |
| SaaS | ₹150/user/month | Unlimited (bundled storage/egress) |
| On-Premise Server | ₹2,40,000 one-time | 400 RPS (`₹6,666.67/mo` over 36 mo) |
| On-Premise Upkeep | ₹3,000/month per server | — |
| Storage | ₹2/GB/month | — |
| Data Transfer Out | ₹5/GB | — |

---

## Database Setup (Neon PostgreSQL)

Normalized schema lives in [database/schema.sql](./database/schema.sql) with 4 core linked tables + settings:
1. `scenarios` (parent UUID table)
2. `workload_inputs` (1:1 FK → `scenarios.id ON DELETE CASCADE`)
3. `cost_estimates` (1:1 FK → `scenarios.id ON DELETE CASCADE`)
4. `scaling_simulations` (1:1 FK → `scenarios.id ON DELETE CASCADE`)
5. `app_settings` (pricing config persistence)

### Setup Steps
1. Create a free project at [https://neon.tech](https://neon.tech) and copy your pooled connection string.
2. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
3. Fill in `DATABASE_URL` and `ROLL_NO`.
4. Create all tables:
   ```bash
   npm run db:init
   ```
   *(Or paste `database/schema.sql` into the Neon SQL Editor.)*

---

## Local Development & Testing

```bash
npm install
npm test          # Runs unit tests in tests/engine.test.mjs
npm run dev       # Starts dev server at http://localhost:3000
npm run build     # Production build
npm run start     # Serves production build
```

> On Windows PowerShell with script restrictions, replace `npm` with `npm.cmd`.

---

## REST API Reference

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/health` | Mandatory hackathon health check (`{ roll_no, problem: 2, commit }`) |
| `GET` | `/api/health` | Detailed API + Neon PostgreSQL 5-table schema diagnostics |
| `POST` | `/api/estimate` | Returns `recommendedServiceModel`, `recommendedDeploymentModel`, `monthlyExpenditure`, `costBreakdown`, `scalingSimulation`, `costSavings`, `slaBreachHours`, plus break-even & mixed strategy |
| `POST` | `/api/simulate` | Dedicated 24-hour elastic scaling simulation |
| `GET` / `POST` | `/api/scenarios` | List (supports `?q=`, `?serviceModel=`) or save scenario across all 4 normalized tables |
| `GET` / `PUT` / `PATCH` / `DELETE` | `/api/scenarios/[id]` | Retrieve, update (metadata or full workload recalculation), or delete a scenario |
| `GET` / `PUT` | `/api/settings` | Read or persist ABES pricing overrides & display currency |

---

## Deployment on Vercel

1. Push the repository to GitHub (`.env.local` is ignored by `.gitignore` — never commit secrets).
2. Import the repository into [Vercel](https://vercel.com).
3. Configure Environment Variables in **Project Settings → Environment Variables**:
   - `DATABASE_URL` (your Neon pooled PostgreSQL connection string)
   - `ROLL_NO` (your hackathon roll number)
   *(Vercel automatically supplies `VERCEL_GIT_COMMIT_SHA` for `GET /health`.)*
4. Deploy.
5. Run `npm run db:init` once against your production `DATABASE_URL` (or paste `database/schema.sql` in Neon).

---

## Architecture

- `src/lib/engine/` — Pure, React-independent calculation modules (`constants.js`, `advisorEngine.js`, `costEngine.js`, `scalingEngine.js`, `analyticsEngine.js`, `evaluator.js`).
- `src/lib/validation/` — Strict workload payload validator & normalizer (`workloadSchema.js`).
- `src/lib/db/` — Neon serverless client, schema initializer, and normalized 4-table repository.
- `src/app/` — Next.js App Router pages, `/health`, and `/api/*` REST routes.
- `src/components/` — Reusable UI primitives, Recharts charts, Advisor form/recommendation views, and Scenario modals.
- `tests/` — Automated Node built-in unit tests (`engine.test.mjs`).
