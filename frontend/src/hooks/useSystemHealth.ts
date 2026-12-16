import { useState, useEffect, useCallback, useRef } from "react";

export type ServiceStatus = "checking" | "online" | "degraded" | "offline";

export interface ServiceHealth {
  status: ServiceStatus;
  latencyMs: number | null;
  lastChecked: Date | null;
  error?: string;
}

export interface SystemHealth {
  ml: ServiceHealth;
  backend: ServiceHealth;
  database: ServiceHealth;
  overallStatus: "operational" | "degraded" | "down";
  refresh: () => void;
  isRefreshing: boolean;
  autoRefreshSecondsLeft: number;
}

/** Latency threshold (ms) above which a service is marked "degraded" */
const DEGRADED_THRESHOLD_MS = 800;
/** Auto-refresh interval in seconds */
const AUTO_REFRESH_INTERVAL_S = 30;

const BACKEND_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_BACKEND_URL ||
  "http://localhost:8080";

const ML_DIRECT_BASE = "http://localhost:8000";

async function pingEndpoint(
  url: string,
  timeoutMs = 5000
): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
    });
    const latencyMs = Date.now() - start;
    clearTimeout(timer);
    if (!res.ok) {
      return { ok: false, latencyMs, error: `HTTP ${res.status}` };
    }
    return { ok: true, latencyMs };
  } catch (err: unknown) {
    clearTimeout(timer);
    const latencyMs = Date.now() - start;
    const message =
      err instanceof Error ? err.message : "Unknown error";
    return { ok: false, latencyMs, error: message };
  }
}

function toServiceHealth(
  result: { ok: boolean; latencyMs: number; error?: string }
): ServiceHealth {
  if (!result.ok) {
    return {
      status: "offline",
      latencyMs: null,
      lastChecked: new Date(),
      error: result.error,
    };
  }
  const status: ServiceStatus =
    result.latencyMs > DEGRADED_THRESHOLD_MS ? "degraded" : "online";
  return {
    status,
    latencyMs: result.latencyMs,
    lastChecked: new Date(),
  };
}

function deriveOverall(
  ml: ServiceHealth,
  backend: ServiceHealth,
  database: ServiceHealth
): SystemHealth["overallStatus"] {
  if (
    ml.status === "offline" ||
    backend.status === "offline" ||
    database.status === "offline"
  )
    return "down";
  if (
    ml.status === "degraded" ||
    backend.status === "degraded" ||
    database.status === "degraded"
  )
    return "degraded";
  if (
    ml.status === "checking" ||
    backend.status === "checking" ||
    database.status === "checking"
  )
    return "degraded";
  return "operational";
}

const CHECKING: ServiceHealth = {
  status: "checking",
  latencyMs: null,
  lastChecked: null,
};

export function useSystemHealth(): SystemHealth {
  const [ml, setMl] = useState<ServiceHealth>(CHECKING);
  const [backend, setBackend] = useState<ServiceHealth>(CHECKING);
  const [database, setDatabase] = useState<ServiceHealth>(CHECKING);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(AUTO_REFRESH_INTERVAL_S);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const refreshingRef = useRef(false);

  const doRefresh = useCallback(async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setIsRefreshing(true);
    setMl((prev) => ({ ...prev, status: "checking" }));
    setBackend((prev) => ({ ...prev, status: "checking" }));
    setDatabase((prev) => ({ ...prev, status: "checking" }));

    // Ping ML directly (port 8000) AND via backend proxy
    const [mlResult, backendResult] = await Promise.all([
      pingEndpoint(`${ML_DIRECT_BASE}/health`),
      pingEndpoint(`${BACKEND_BASE}/api/health`),
    ]);

    const mlHealth = toServiceHealth(mlResult);
    // Database is inferred from backend: if backend is up, DB is connected
    // (the backend health endpoint only returns UP when DB is reachable)
    const backendHealth = toServiceHealth(backendResult);
    const dbHealth: ServiceHealth = backendResult.ok
      ? { status: backendHealth.status === "degraded" ? "degraded" : "online", latencyMs: backendResult.latencyMs, lastChecked: new Date() }
      : { status: "offline", latencyMs: null, lastChecked: new Date(), error: "Backend unreachable" };

    setMl(mlHealth);
    setBackend(backendHealth);
    setDatabase(dbHealth);
    refreshingRef.current = false;
    setIsRefreshing(false);
    setSecondsLeft(AUTO_REFRESH_INTERVAL_S);
  }, []);

  // Initial load
  useEffect(() => {
    void doRefresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-refresh interval — paused when tab hidden
  useEffect(() => {
    const startPolling = () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);

      intervalRef.current = setInterval(() => {
        if (!document.hidden) {
          void doRefresh();
        }
      }, AUTO_REFRESH_INTERVAL_S * 1000);

      countdownRef.current = setInterval(() => {
        if (!document.hidden) {
          setSecondsLeft((s) => (s <= 1 ? AUTO_REFRESH_INTERVAL_S : s - 1));
        }
      }, 1000);
    };

    startPolling();

    const handleVisibility = () => {
      if (!document.hidden) {
        // Tab became visible — refresh immediately then restart interval
        void doRefresh();
        startPolling();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  // doRefresh is stable (useCallback with no deps that change); omitting from
  // array avoids restarting the interval on every render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    ml,
    backend,
    database,
    overallStatus: deriveOverall(ml, backend, database),
    refresh: () => void doRefresh(),
    isRefreshing,
    autoRefreshSecondsLeft: secondsLeft,
  };
}

