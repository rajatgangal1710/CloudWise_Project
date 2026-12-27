# CloudWise — Detailed Implementation Plan

**Project:** CloudWise — Cloud Service Model & Cost Advisor  
**Event:** Cloud Hackathon 2026 (Problem 2)  
**Stack:** Next.js 15 (App Router, JavaScript) · React 19 · Tailwind CSS v4 · Recharts · Lucide React · Neon PostgreSQL · Vercel

---

## Phase 1 — Foundation & Architecture (Completed)
- [x] Initialize Next.js App Router project strictly in JavaScript (zero TypeScript).
- [x] Configure `@/*` path alias (`jsconfig.json`), Tailwind CSS v4 (`postcss.config.mjs`, `globals.css`), and `.env.example`.
- [x] Build responsive SaaS dashboard shell (`AppShell`, `Sidebar`, `TopBar`) with white/light-grey canvas and navy blue / purple accents.
- [x] Implement all 8 navigation routes: Dashboard, Workload Advisor, Cost Comparison, Scaling Simulator, Saved Scenarios, Compare Scenarios, How It Works, Settings.
- [x] Build shared React Context (`CloudWiseProvider`) syncing active workload draft, live evaluation, currency, and DB health across routes.

## Phase 2 — Decision, Cost & Scaling Engines (Completed)
- [x] **Validation (`src/lib/validation/workloadSchema.js`)** — Strict normalization, bounds clamping, and REST payload validation.
- [x] **Advisor Engine (`src/lib/engine/advisorEngine.js`)** — Multi-criteria deterministic scoring for IaaS, PaaS, SaaS and Public, Private, Hybrid, Community clouds with factor-by-factor point deltas.
- [x] **Cost Engine (`src/lib/engine/costEngine.js`)** — Itemized 730h/month TCO breakdown with region multipliers, elastic efficiency, SaaS volume discounts, and engineering operations overhead.
- [x] **Scaling Simulator (`src/lib/engine/scalingEngine.js`)** — 24-hour demand profile simulation comparing static fixed provisioning against threshold-based elastic auto-scaling with cold-start step lag and SLA risk detection.

## Phase 3 — Data Layer & REST APIs (Completed)
- [x] **Neon Serverless Client (`src/lib/db/client.js`)** — Safe connection pooling, health checks, and explicit `DatabaseNotConfiguredError` when `DATABASE_URL` is absent.
- [x] **Schema & Repository (`src/lib/db/schema.js`, `src/lib/db/scenariosRepo.js`, `scripts/init-db.mjs`)** — Real CRUD queries against `scenarios` and `app_settings` tables.
- [x] **REST Endpoints:**
  - `GET /api/health`
  - `POST /api/estimate`
  - `POST /api/simulate`
  - `GET / PUT /api/settings`
  - `GET / POST /api/scenarios`
  - `GET / PATCH / DELETE /api/scenarios/[id]`

## Phase 4 — Next-Level Hackathon Polish (Recommended Next Steps)
1. **PDF / JSON Executive Report Export** — Export recommendation scorecards, cost tables, and 24-hour charts for stakeholder presentations.
2. **Inline Scenario Rename & Tag Editing** — Add an edit modal on `/scenarios` wired to the existing `PATCH /api/scenarios/[id]` route.
3. **Custom 24-Hour Curve Editor** — Allow dragging hourly traffic points directly on the Scaling Simulator chart.
4. **Cloud Provider Rate Presets** — Add quick-switch pricing profiles for AWS, GCP, and Azure benchmark rates in Settings.
5. **Automated Test Suite** — Add Node built-in test runner (`node --test`) unit tests covering `advisorEngine`, `costEngine`, `scalingEngine`, and `workloadSchema`.
6. **Multi-User Authentication (Optional)** — Scope saved scenarios per workspace/team when deployed publicly on Vercel.
