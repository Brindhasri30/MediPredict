export interface HealthResponse {
  status: string;
  service: string;
}

export interface ForecastRecord {
  date: string;
  department: string;
  actual_patient_count: number;
  predicted_patient_count: number;
  prediction_error: number;
  absolute_error: number;
  percentage_error: number;
}

export interface AnomalyRecord {
  date: string;
  department: string;
  actual_patient_count: number;
  predicted_patient_count: number;
  prediction_error: number;
  absolute_error: number;
  anomaly_threshold: number;
  anomaly_score: number;
  anomaly_label: "NORMAL" | "PATIENT_SURGE" | "PATIENT_DROP";
  severity: "NORMAL" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  explanation: string;
}

export interface ResourceRecord {
  date: string;
  department: string;
  predicted_patient_count: number;
  doctors_available: number;
  required_doctors: number;
  doctor_gap: number;
  doctor_status: string;
  nurses_available: number;
  required_nurses: number;
  nurse_gap: number;
  nurse_status: string;
  specialists_available: number;
  required_specialists: number;
  specialist_gap: number;
  specialist_status: string;
  beds_available: number;
  required_beds: number;
  bed_gap: number;
  bed_status: string;
  opd_rooms_available: number;
  required_opd_rooms: number;
  opd_room_gap: number;
  opd_room_status: string;
  overall_resource_status: string;
  resource_recommendation: string;
}

export interface ResourcePriorityRecord {
  date: string;
  department: string;
  predicted_patient_count: number;
  anomaly_label: string;
  resource_name: string;
  required_resource: number;
  available_resource: number;
  resource_gap: number;
  priority_score: number;
  priority_level: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  allocation_recommendation: string;
}

export interface DashboardSummary {
  forecasting: {
    models: Array<{
      Model: string;
      MAE: number;
      RMSE: number;
      R2: number;
      MAPE: number;
    }>;
    ranking: string[];
    selected_model: string;
    reason: string;
  };
  anomalies: {
    total_records: number;
    normal_records: number;
    anomaly_records: number;
    patient_surge_count: number;
    patient_drop_count: number;
    anomaly_percentage: number;
    low_severity_count: number;
    medium_severity_count: number;
    high_severity_count: number;
    critical_severity_count: number;
  };
  resources: {
    total_records: number;
    records_with_doctor_shortage: number;
    records_with_nurse_shortage: number;
    records_with_specialist_shortage: number;
    records_with_bed_shortage: number;
    records_with_opd_room_shortage: number;
    records_with_any_shortage: number;
    doctor_shortage_percentage: number;
    nurse_shortage_percentage: number;
    specialist_shortage_percentage: number;
    bed_shortage_percentage: number;
    opd_room_shortage_percentage: number;
  };
  optimization: {
    total_records: number;
    total_shortage_records: number;
    doctor_shortage_records: number;
    nurse_shortage_records: number;
    specialist_shortage_records: number;
    bed_shortage_records: number;
    opd_room_shortage_records: number;
    critical_priority_records: number;
    high_priority_records: number;
    medium_priority_records: number;
    low_priority_records: number;
    most_affected_department: string;
    most_common_shortage_resource: string;
  };
}

export interface DepartmentResponse {
  departments: string[];
}

export interface HospitalDailyData {
  id: number;
  date: string;
  department: string;
  patientCount: number;
  doctorsAvailable: number;
  nursesAvailable: number;
  specialistsAvailable: number;
  bedsAvailable: number;
  opdRoomsAvailable: number;
  temperatureC: number;
  humidity: number;
  rainfallMm: number;
  aqi: number;
  pm25: number;
  pm10: number;
  holiday: number;
  weekday: number;
  month: number;
  year: number;
}

export interface HospitalSummary {
  totalRecords: number;
  totalPatients: number;
  avgPatients: number;
  avgDoctors: number;
  avgNurses: number;
  avgBeds: number;
  avgOpdRooms: number;
}

export interface PaginatedResponse<T> {
  content: T[];
  pageable: any;
  last: boolean;
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  sort: any;
  first: boolean;
  numberOfElements: number;
  empty: boolean;
}

export interface ShapFactor {
  feature: string;
  feature_name: string;
  group?: string;
  value: number;
  value_formatted: string;
  shap_value: number;
  direction: "positive" | "negative";
  explanation: string;
}

export interface FeatureGroupContribution {
  name: string;
  shap_sum: number;
  direction: "positive" | "negative";
  top_feature: string;
  factor_count: number;
}

export interface ShapExplanation {
  prediction: number;
  raw_prediction?: number;
  base_value: number;
  shap_sum?: number;
  additivity_check_passed?: boolean;
  units?: string;
  top_positive_factors: ShapFactor[];
  top_negative_factors: ShapFactor[];
  feature_groups?: FeatureGroupContribution[];
  all_factors: ShapFactor[];
  narrative_explanation: string;
  shap_disabled?: boolean;
}

export interface PredictionResult {
  id?: number;
  date: string;
  department: string;
  actualPatientCount?: number;
  predictedPatientCount: number;
  predictionError?: number;
  anomalyLabel?: string;
  severity?: string;
  requiredDoctors?: number;
  requiredNurses?: number;
  requiredSpecialists?: number;
  requiredBeds?: number;
  requiredOpdRooms?: number;
  shapExplanation?: ShapExplanation;
}

