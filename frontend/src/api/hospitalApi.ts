import type { HospitalDailyData, HospitalSummary, PaginatedResponse } from "../types/api";

const API_BASE_URL = "http://localhost:8080/api";

interface GetHospitalDataParams {
  department?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  size?: number;
}

export const hospitalApi = {
  async getHospitalData(params: GetHospitalDataParams = {}): Promise<PaginatedResponse<HospitalDailyData>> {
    const query = new URLSearchParams();
    if (params.department && params.department !== "All Departments") query.append("department", params.department);
    if (params.startDate) query.append("startDate", params.startDate);
    if (params.endDate) query.append("endDate", params.endDate);
    if (params.page !== undefined) query.append("page", params.page.toString());
    if (params.size !== undefined) query.append("size", params.size.toString());

    const response = await fetch(`${API_BASE_URL}/hospital-data?${query.toString()}`);
    if (!response.ok) {
      throw new Error(`Error fetching hospital data: ${response.statusText}`);
    }
    return response.json();
  },

  async getHospitalDataSummary(params: Omit<GetHospitalDataParams, 'page' | 'size'> = {}): Promise<HospitalSummary> {
    const query = new URLSearchParams();
    if (params.department && params.department !== "All Departments") query.append("department", params.department);
    if (params.startDate) query.append("startDate", params.startDate);
    if (params.endDate) query.append("endDate", params.endDate);

    const response = await fetch(`${API_BASE_URL}/hospital-data/summary?${query.toString()}`);
    if (!response.ok) {
      throw new Error(`Error fetching hospital data summary: ${response.statusText}`);
    }
    return response.json();
  }
};
