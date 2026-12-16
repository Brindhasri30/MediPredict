import { useState, useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Activity,
  TrendingUp,
  AlertTriangle,
  Bed,
  Database,
  Layers,
  Award,
  Menu,
  X,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  HeartPulse,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSystemHealth } from "@/hooks/useSystemHealth";
import { HeaderStatusPill } from "@/components/status/HeaderStatusPill";
import { ToastProvider } from "@/components/status/Toast";

interface NavGroup {
  title: string;
  items: {
    path: string;
    label: string;
    icon: React.ElementType;
  }[];
}

const navGroups: NavGroup[] = [
  {
    title: "Overview",
    items: [{ path: "/", label: "Home", icon: Activity }],
  },
  {
    title: "Planning & Alerts",
    items: [
      { path: "/forecast", label: "Shift & Demand Planner", icon: TrendingUp },
      { path: "/anomalies", label: "Surge & Drop Alerts", icon: AlertTriangle },
      { path: "/resources", label: "Staff & Bed Allocation", icon: Bed },
    ],
  },
  {
    title: "Hospital Records",
    items: [
      { path: "/departments", label: "Departments", icon: Layers },
      { path: "/historical-data", label: "Daily Visit Logs", icon: Database },
      { path: "/model-performance", label: "Forecast Accuracy", icon: Award },
    ],
  },
];

const ROUTE_META: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Hospital Operations Overview",
    subtitle: "Daily outpatient demand, staffing readiness & unusual patient surge alerts",
  },
  "/dashboard": {
    title: "Hospital Operations Overview",
    subtitle: "Daily outpatient demand, staffing readiness & unusual patient surge alerts",
  },
  "/forecast": {
    title: "Shift & Demand Planner",
    subtitle: "Forecast upcoming outpatient volume and check doctor, nurse & bed readiness",
  },
  "/anomalies": {
    title: "Surge & Drop Alerts",
    subtitle: "Review days where actual patient arrivals sharply exceeded or dropped below expectations",
  },
  "/resources": {
    title: "Staff & Bed Allocation",
    subtitle: "Spot doctor, nurse, specialist, bed & OPD room shortages before shifts begin",
  },
  "/departments": {
    title: "Departments",
    subtitle: "Patient volume benchmarks and capacity readiness across 7 outpatient units",
  },
  "/historical-data": {
    title: "Daily Visit Logs",
    subtitle: "Recorded daily outpatient visits, staffing levels, and local weather history",
  },
  "/dataset": {
    title: "Daily Visit Logs",
    subtitle: "Recorded daily outpatient visits, staffing levels, and local weather history",
  },
  "/model-performance": {
    title: "Forecast Accuracy",
    subtitle: "Verified accuracy benchmarks and how forecasts weigh demand drivers",
  },
  "/performance": {
    title: "Forecast Accuracy",
    subtitle: "Verified accuracy benchmarks and how forecasts weigh demand drivers",
  },
};

export default function DashboardLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("medipredict-theme") === "dark";
  });

  const health = useSystemHealth();
  const location = useLocation();
  const pageMeta = ROUTE_META[location.pathname] ?? {
    title: "MediPredict",
    subtitle: "Hospital Outpatient Planning & Capacity Portal",
  };

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      localStorage.setItem("medipredict-theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("medipredict-theme", "light");
    }
  }, [isDark]);

  return (
    <ToastProvider>
      <div className="min-h-screen flex flex-col md:flex-row text-slate-900 dark:text-slate-100">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md sticky top-0 z-50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-gradient-to-br from-indigo-600 to-teal-600 rounded-xl text-white shadow-sm">
              <HeartPulse className="h-4 w-4" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white block leading-none">
                MediPredict
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Outpatient Care
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <HeaderStatusPill health={health} />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsDark(!isDark)}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="rounded-xl"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-xl"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>

        {/* Sidebar */}
        <aside
          className={`
            fixed inset-y-0 left-0 z-40 border-r border-slate-200/80 dark:border-slate-800
            bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl
            transform transition-all duration-300 ease-in-out
            md:sticky md:top-0 md:h-screen md:translate-x-0 flex flex-col justify-between
            ${isCollapsed ? "md:w-[78px]" : "w-64"}
            ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}
          `}
        >
          <div className="flex flex-col flex-1 overflow-y-auto">
            {/* Brand Header */}
            <div
              className={`p-5 hidden md:flex items-center border-b border-slate-100 dark:border-slate-800 ${
                isCollapsed ? "justify-center px-3" : "justify-between"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 bg-gradient-to-br from-indigo-600 via-indigo-600 to-teal-500 rounded-xl text-white shadow-md shadow-indigo-600/20 shrink-0">
                  <HeartPulse className="h-5 w-5" />
                </div>
                {!isCollapsed && (
                  <div className="min-w-0">
                    <h2 className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white truncate">
                      MediPredict
                    </h2>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                      Outpatient Portal
                    </p>
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <button
                  type="button"
                  onClick={() => setIsCollapsed(true)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Collapse sidebar"
                  aria-label="Collapse sidebar"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )}
            </div>

            {isCollapsed && (
              <div className="hidden md:flex justify-center pt-3">
                <button
                  type="button"
                  onClick={() => setIsCollapsed(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Expand sidebar"
                  aria-label="Expand sidebar"
                >
                  <PanelLeftOpen className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Grouped Navigation */}
            <nav
              className={`p-3 space-y-5 mt-1 ${
                isCollapsed ? "px-2.5" : "px-4"
              }`}
            >
              {navGroups.map((group) => (
                <div key={group.title} className="space-y-1">
                  {!isCollapsed && (
                    <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-1.5">
                      {group.title}
                    </p>
                  )}
                  {group.items.map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/"}
                      title={isCollapsed ? item.label : undefined}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={({ isActive }) => `
                        relative flex items-center gap-3 rounded-xl text-xs sm:text-sm font-medium transition-all duration-200
                        ${isCollapsed ? "justify-center p-2.5" : "px-3.5 py-2.5"}
                        ${
                          isActive
                            ? "bg-gradient-to-r from-indigo-50 to-indigo-50/40 dark:from-indigo-950/70 dark:to-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-200/70 dark:border-indigo-800/60 shadow-2xs"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 border border-transparent"
                        }
                      `}
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && !isCollapsed && (
                            <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-indigo-600 dark:bg-indigo-400" />
                          )}
                          <item.icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive
                                ? "text-indigo-600 dark:text-indigo-400"
                                : "text-slate-400 dark:text-slate-500"
                            }`}
                          />
                          {!isCollapsed && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              ))}
            </nav>
          </div>

          {/* Sidebar Footer */}
          {!isCollapsed ? (
            <div className="p-4 border-t border-slate-100 dark:border-slate-800">
              <div className="p-3.5 rounded-xl bg-gradient-to-br from-indigo-50/90 via-slate-50 to-teal-50/70 dark:from-indigo-950/40 dark:via-slate-800/60 dark:to-teal-950/30 border border-indigo-100/80 dark:border-slate-700/80">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  <HeartPulse className="h-3.5 w-3.5" />
                  <span>Outpatient Care Hub</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  7 outpatient departments · Daily shift &amp; bed planning ready
                </p>
              </div>
            </div>
          ) : (
            <div className="hidden md:flex justify-center p-3 border-t border-slate-100 dark:border-slate-800">
              <div
                className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400"
                title="Outpatient Care Hub · 7 Clinical Units"
              >
                <HeartPulse className="h-4 w-4" />
              </div>
            </div>
          )}
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col min-w-0 min-h-screen">
          <header className="hidden md:flex sticky top-0 z-30 h-16 border-b border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl items-center justify-between px-6 lg:px-8">
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight truncate">
                {pageMeta.title}
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {pageMeta.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <HeaderStatusPill health={health} />
              <Button
                variant="outline"
                size="icon"
                onClick={() => setIsDark(!isDark)}
                aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                title={isDark ? "Switch to light mode" : "Switch to dark mode"}
                className="h-8 w-8 rounded-full"
              >
                {isDark ? (
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-slate-600" />
                )}
              </Button>
            </div>
          </header>

          <div className="p-4 sm:p-6 lg:p-8 flex-1 max-w-[1600px] w-full mx-auto">
            <Outlet context={{ health }} />
          </div>
        </main>

        {/* Mobile Overlay */}
        {isMobileMenuOpen && (
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-30 md:hidden transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}
      </div>
    </ToastProvider>
  );
}
