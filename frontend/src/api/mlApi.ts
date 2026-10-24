import { fetchJson } from "./apiClient";
import type {
  ForecastRecord,
  AnomalyRecord,
  ResourceRecord,
  ResourcePriorityRecord,
  DashboardSummary,
  DepartmentResponse,
  HealthResponse,
  PredictionResult,
} from "../types/api";

export const mlApi = {
  getMlHealth: (): Promise<HealthResponse> => {
    return fetchJson<HealthResponse>("/api/ml/health");
  },

  getForecast: (params?: {
    department?: string;
    date?: string;
  }): Promise<ForecastRecord[]> => {
    return fetchJson<ForecastRecord[]>("/api/ml/forecast", params);
  },

  getAnomalies: (params?: {
    department?: string;
    anomaly_label?: string;
    severity?: string;
  }): Promise<AnomalyRecord[]> => {
    return fetchJson<AnomalyRecord[]>("/api/ml/anomalies", params);
  },

  getResources: (params?: {
    department?: string;
    date?: string;
  }): Promise<ResourceRecord[]> => {
    return fetchJson<ResourceRecord[]>("/api/ml/resources", params);
  },

  getResourcePriority: (params?: {
    department?: string;
    priority_level?: string;
  }): Promise<ResourcePriorityRecord[]> => {
    return fetchJson<ResourcePriorityRecord[]>(
      "/api/ml/resource-priority",
      params
    );
  },

  getDashboardSummary: (): Promise<DashboardSummary> => {
    return fetchJson<DashboardSummary>("/api/ml/dashboard-summary");
  },

  getDepartments: (): Promise<DepartmentResponse> => {
    return fetchJson<DepartmentResponse>("/api/ml/departments");
  },

  generatePrediction: (data: { date: string; department: string }): Promise<PredictionResult> => {
    return fetchJson<PredictionResult>("/api/ml/predict", undefined, {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    });
  },

  generateFutureForecast: (data: {
    forecastDate: string;
    department: string;
    doctorsAvailable?: number;
    nursesAvailable?: number;
    specialistsAvailable?: number;
    bedsAvailable?: number;
    opdRoomsAvailable?: number;
    temperatureC?: number;
    humidity?: number;
    rainfallMm?: number;
    aqi?: number;
    pm25?: number;
    pm10?: number;
  }): Promise<PredictionResult> => {
    return fetchJson<PredictionResult>("/api/ml/forecast/future", undefined, {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    });
  },

  getPredictionResult: (params: { date: string; department: string }): Promise<PredictionResult> => {
    return fetchJson<PredictionResult>("/api/ml/prediction-result", params);
  },

  getPredictionExplanation: (data: Record<string, any>): Promise<import("../types/api").ShapExplanation> => {
    return fetchJson<import("../types/api").ShapExplanation>("/api/ml/predict/explain", undefined, {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" },
    });
  },
};

