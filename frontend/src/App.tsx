import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./components/layout/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Forecast from "./pages/Forecast";
import Anomalies from "./pages/Anomalies";
import Resources from "./pages/Resources";
import HistoricalData from "./pages/HistoricalData";
import Departments from "./pages/Departments";
import ModelPerformance from "./pages/ModelPerformance";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="forecast" element={<Forecast />} />
          <Route path="anomalies" element={<Anomalies />} />
          <Route path="resources" element={<Resources />} />
          <Route path="historical-data" element={<HistoricalData />} />
          <Route path="dataset" element={<HistoricalData />} />
          <Route path="departments" element={<Departments />} />
          <Route path="model-performance" element={<ModelPerformance />} />
          <Route path="performance" element={<ModelPerformance />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
