"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  BookmarkCheck,
  Cloud,
  Columns3,
  DollarSign,
  LayoutDashboard,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useCloudWise } from "@/components/providers/CloudWiseProvider";

export const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/advisor", label: "Workload Advisor", icon: Sparkles },
  { href: "/cost-comparison", label: "Cost Comparison", icon: DollarSign },
  { href: "/scaling-simulator", label: "Scaling Simulator", icon: Activity },
  { href: "/scenarios", label: "Saved Scenarios", icon: BookmarkCheck },
  { href: "/compare", label: "Compare Scenarios", icon: Columns3 },
  { href: "/how-it-works", label: "How It Works", icon: BookOpen },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const pathname = usePathname();
  const { dbHealth } = useCloudWise();

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-navy-950/40 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-white transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          open ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        )}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link href="/" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-navy-900 to-purple-600 text-white shadow-sm">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-tight text-navy-900">
                  CloudWise
                </span>
              </div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-purple-600">
                Hackathon 2026 · P2
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted/70">
            Platform
          </p>
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
                  isActive
                    ? "bg-navy-900 text-white shadow-sm"
                    : "text-ink-muted hover:bg-navy-50 hover:text-navy-900"
                )}
              >
                <Icon
                  className={cn(
                    "h-4.5 w-4.5 shrink-0 transition-colors",
                    isActive
                      ? "text-purple-200"
                      : "text-ink-muted/80 group-hover:text-purple-600"
                  )}
                />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer DB Status */}
        <div className="border-t border-border p-4">
          <Link
            href="/settings"
            onClick={onClose}
            className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:border-purple-200 hover:bg-purple-50/40"
          >
            <span
              className={cn(
                "h-2.5 w-2.5 shrink-0 rounded-full",
                dbHealth.connected && dbHealth.schemaReady
                  ? "bg-emerald-500 ring-4 ring-emerald-500/15"
                  : dbHealth.configured
                    ? "bg-amber-500 ring-4 ring-amber-500/15"
                    : "bg-slate-400 ring-4 ring-slate-400/15"
              )}
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-navy-900">
                {dbHealth.connected && dbHealth.schemaReady
                  ? "Neon Postgres Live"
                  : dbHealth.configured
                    ? "DB Setup Pending"
                    : "Local Engine Active"}
              </p>
              <p className="truncate text-[11px] text-ink-muted">
                {dbHealth.connected && dbHealth.schemaReady
                  ? "Scenario storage ready"
                  : "Configure DATABASE_URL"}
              </p>
            </div>
          </Link>
        </div>
      </aside>
    </>
  );
}
