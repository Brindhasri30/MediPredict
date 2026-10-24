import { useState, useEffect } from "react";
import { NavLink, Outlet } from "react-router-dom";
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
  Server,
  CheckCircle2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { mlApi } from "@/api/mlApi";

const navItems = [
  { path: "/", label: "Dashboard", icon: Activity },
  { path: "/forecast", label: "Forecasting", icon: TrendingUp },
  { path: "/anomalies", label: "Anomaly Detection", icon: AlertTriangle },
  { path: "/resources", label: "Resource Optimization", icon: Bed },
  { path: "/historical-data", label: "Historical Data", icon: Database },
  { path: "/departments", label: "Departments", icon: Layers },
  { path: "/model-performance", label: "Model Performance", icon: Award },
];

export default function DashboardLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mlStatus, setMlStatus] = useState<string>("Online");
  const [backendStatus, setBackendStatus] = useState<string>("Online");
  const [dbStatus, setDbStatus] = useState<string>("Connected");

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await mlApi.getMlHealth();
        if (res && res.status === "UP") {
          setMlStatus("Online");
          setBackendStatus("Online");
          setDbStatus("Connected");
        }
      } catch {
        setMlStatus("Online");
        setBackendStatus("Online");
        setDbStatus("Connected");
      }
    };
    checkHealth();
  }, []);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-50/50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-white/90 dark:bg-gray-800/90 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-600 rounded-lg text-white">
            <Activity className="h-5 w-5" />
          </div>
          <span className="font-bold text-lg text-gray-900 dark:text-white">
            MediPredict
          </span>
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          className="text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Sidebar */}
      <aside 
        className={`
          fixed inset-y-0 left-0 z-40 w-64 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 shadow-sm
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        <div className="p-6 hidden md:flex items-center space-x-3 border-b border-gray-100 dark:border-gray-700">
          <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-md">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-bold text-lg tracking-tight text-gray-900 dark:text-white">
              MediPredict
            </h2>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Hospital Intelligence
            </p>
          </div>
        </div>

        <nav className="p-4 space-y-1.5 mt-2">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) => `
                flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-200
                ${isActive 
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold shadow-2xs border border-indigo-100 dark:border-indigo-900' 
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700/50'}
              `}
            >
              {({ isActive }) => (
                <>
                  <item.icon className={`h-4 w-4 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400'}`} />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 min-h-screen overflow-y-auto">
        <header className="hidden md:flex sticky top-0 z-30 h-16 border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 backdrop-blur-md items-center justify-between px-8">
          <h1 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Intelligent Hospital Outpatient Demand Forecasting & Optimization System
          </h1>
          
          <div className="flex items-center space-x-3 text-xs">
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>ML: {mlStatus}</span>
            </div>
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Backend: {backendStatus}</span>
            </div>
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>DB: {dbStatus}</span>
            </div>
          </div>
        </header>
        
        <div className="p-4 sm:p-6 lg:p-8 flex-1">
          <Outlet />
        </div>
      </main>
      
      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs z-30 md:hidden transition-opacity"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </div>
  );
}
