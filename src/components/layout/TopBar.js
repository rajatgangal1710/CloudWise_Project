"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Sparkles } from "lucide-react";
import { NAV_ITEMS } from "./Sidebar";
import { useCloudWise } from "@/components/providers/CloudWiseProvider";

const PAGE_DESCRIPTIONS = {
  "/": "Executive overview of your active cloud architecture and cost posture.",
  "/advisor": "Multi-criteria recommendations for service and deployment models.",
  "/cost-comparison": "Itemized monthly TCO across IaaS, PaaS, SaaS, and deployment tiers.",
  "/scaling-simulator": "24-hour fixed vs. elastic auto-scaling simulation and waste analysis.",
  "/scenarios": "Manage, inspect, and reload saved scenarios from Neon PostgreSQL.",
  "/compare": "Side-by-side matrix comparing saved cloud architecture scenarios.",
  "/how-it-works": "Transparent scoring weights, formulas, elastic math, and API docs.",
  "/settings": "Database diagnostics, currency, and pricing rate assumptions.",
};

export default function TopBar({ onMenuClick }) {
  const pathname = usePathname();
  const { workload, evaluation } = useCloudWise();
  const activeItem =
    NAV_ITEMS.find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
    ) || NAV_ITEMS[0];

  const description = PAGE_DESCRIPTIONS[activeItem.href] || "";

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-xl border border-border p-2 text-navy-900 hover:bg-surface-muted lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold tracking-tight text-navy-900">
            {activeItem.label}
          </h1>
          <p className="hidden truncate text-xs text-ink-muted sm:block">
            {description}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs md:flex">
          <span className="max-w-[160px] truncate font-semibold text-navy-900">
            {workload.name}
          </span>
          <span className="text-slate-300">|</span>
          <span className="font-semibold text-purple-700">
            {evaluation.advisor.recommendedServiceModel} ·{" "}
            {evaluation.advisor.recommendedDeploymentModel}
          </span>
        </div>

        <Link
          href="/advisor"
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-navy-900 to-purple-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Evaluate Workload</span>
          <span className="sm:hidden">Advisor</span>
        </Link>
      </div>
    </header>
  );
}
