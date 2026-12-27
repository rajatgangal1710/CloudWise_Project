"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CURRENCY_META, DEFAULT_PRICING_CONFIG, DEFAULT_WORKLOAD } from "@/lib/engine/constants";
import { evaluateWorkload } from "@/lib/engine/evaluator";
import { normalizeWorkload } from "@/lib/validation/workloadSchema";

const CloudWiseContext = createContext(null);
const WORKLOAD_STORAGE_KEY = "cloudwise.activeWorkload.v2";

export function CloudWiseProvider({ children }) {
  const [workload, setWorkloadState] = useState(DEFAULT_WORKLOAD);
  const [pricingConfig, setPricingConfig] = useState(DEFAULT_PRICING_CONFIG);
  const [dbHealth, setDbHealth] = useState({
    checked: false,
    configured: false,
    connected: false,
    schemaReady: false,
    message: "Checking database connection...",
  });
  const [hydrated, setHydrated] = useState(false);

  // Restore active working draft from localStorage after mount (prevents SSR mismatch).
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        setWorkloadState(normalizeWorkload(parsed));
      }
    } catch {
      // Ignore malformed local storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(workload));
    } catch {
      // Ignore storage quota errors
    }
  }, [workload, hydrated]);

  const refreshHealth = useCallback(async () => {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const data = await res.json();
      setDbHealth({ checked: true, ...data.database });
    } catch {
      setDbHealth({
        checked: true,
        configured: false,
        connected: false,
        schemaReady: false,
        message: "Unable to reach health endpoint.",
      });
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const data = await res.json();
      if (data?.config) {
        setPricingConfig({ ...DEFAULT_PRICING_CONFIG, ...data.config });
      }
    } catch {
      // Keep default pricing config
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    refreshSettings();
  }, [refreshHealth, refreshSettings]);

  const updateWorkload = useCallback((patch) => {
    setWorkloadState((prev) => normalizeWorkload({ ...prev, ...patch }));
  }, []);

  const setWorkload = useCallback((next) => {
    setWorkloadState(normalizeWorkload(next));
  }, []);

  const resetWorkload = useCallback(() => {
    setWorkloadState(DEFAULT_WORKLOAD);
  }, []);

  const evaluation = useMemo(
    () => evaluateWorkload(workload, pricingConfig),
    [workload, pricingConfig]
  );

  const currency = pricingConfig.currency || "INR";
  const currencyRate = CURRENCY_META[currency]?.rate ?? 1;

  const convertAmount = useCallback(
    (usdValue) => Number(usdValue || 0) * currencyRate,
    [currencyRate]
  );

  const value = useMemo(
    () => ({
      workload,
      updateWorkload,
      setWorkload,
      resetWorkload,
      evaluation,
      pricingConfig,
      setPricingConfig,
      refreshSettings,
      dbHealth,
      refreshHealth,
      currency,
      convertAmount,
      hydrated,
    }),
    [
      workload,
      updateWorkload,
      setWorkload,
      resetWorkload,
      evaluation,
      pricingConfig,
      refreshSettings,
      dbHealth,
      refreshHealth,
      currency,
      convertAmount,
      hydrated,
    ]
  );

  return <CloudWiseContext.Provider value={value}>{children}</CloudWiseContext.Provider>;
}

export function useCloudWise() {
  const ctx = useContext(CloudWiseContext);
  if (!ctx) {
    throw new Error("useCloudWise must be used inside CloudWiseProvider");
  }
  return ctx;
}
