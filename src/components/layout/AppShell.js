"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

export default function AppShell({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-surface text-ink">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onMenuClick={() => setSidebarOpen(true)} />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="border-t border-border bg-white/60 px-4 py-3 text-center text-xs text-ink-muted sm:px-8">
          CloudWise — Cloud Service Model &amp; Cost Advisor · Cloud Hackathon 2026 (Problem 2) · Powered by Next.js, Recharts &amp; Neon PostgreSQL
        </footer>
      </div>
    </div>
  );
}
