import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Button } from "./ui/button";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { hospitalApi } from "../api/hospitalApi";
import type { HospitalDailyData, HospitalSummary, PaginatedResponse } from "../types/api";

interface HistoricalDataSectionProps {
  selectedDept: string;
  startDate: string;
  endDate: string;
}

export function HistoricalDataSection({ selectedDept, startDate, endDate }: HistoricalDataSectionProps) {
  const [data, setData] = useState<HospitalDailyData[]>([]);
  const [summary, setSummary] = useState<HospitalSummary | null>(null);
  
  const [page, setPage] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const size = 50; // Fixed page size

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async (currentPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const filters = {
        department: selectedDept,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      };
      
      const [dataResponse, summaryResponse] = await Promise.all([
        hospitalApi.getHospitalData({ ...filters, page: currentPage, size }),
        hospitalApi.getHospitalDataSummary(filters)
      ]);

      setData(dataResponse.content);
      setTotalPages(dataResponse.totalPages);
      setSummary(summaryResponse);
    } catch (err) {
      console.error(err);
      setError("Unable to load hospital operational data.");
    } finally {
      setLoading(false);
    }
  }, [selectedDept, startDate, endDate, size]);

  // Refetch when filters or page changes
  useEffect(() => {
    fetchData(page);
  }, [fetchData, page]);

  // Reset page to 0 when filters change
  useEffect(() => {
    setPage(0);
  }, [selectedDept, startDate, endDate]);

  const handleNextPage = () => {
    if (page < totalPages - 1) setPage(p => p + 1);
  };

  const handlePrevPage = () => {
    if (page > 0) setPage(p => p - 1);
  };

  if (loading && data.length === 0) {
    return (
      <div className="flex justify-center items-center h-48 border rounded-lg bg-gray-50/50">
        <p className="text-gray-500 animate-pulse font-medium">Loading hospital data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col justify-center items-center h-48 border border-red-200 rounded-lg bg-red-50 p-6">
        <p className="text-red-600 mb-4 font-medium">{error}</p>
        <Button onClick={() => fetchData(page)} variant="outline" className="border-red-300 text-red-700 hover:bg-red-100">
          Retry
        </Button>
      </div>
    );
  }

  if (!loading && data.length === 0) {
    return (
      <div className="flex justify-center items-center h-48 border rounded-lg bg-gray-50/50">
        <p className="text-gray-500 font-medium">No hospital data available for the selected filters.</p>
      </div>
    );
  }

  // Chart data formatting
  const lineChartData = data.slice().sort((a, b) => a.date.localeCompare(b.date));
  
  const resourceData = summary ? [
    { name: "Doctors", value: Math.round(summary.avgDoctors) },
    { name: "Nurses", value: Math.round(summary.avgNurses) },
    { name: "Beds", value: Math.round(summary.avgBeds) },
    { name: "OPD Rooms", value: Math.round(summary.avgOpdRooms) },
  ] : [];

  return (
    <div className="space-y-6 mt-12 mb-12">
      <div>
        <h2 className="text-2xl font-bold tracking-tight mb-1">Hospital Operational Data</h2>
        <p className="text-muted-foreground text-sm">Daily hospital outpatient and resource information.</p>
      </div>

      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Historical Hospital Data</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold">{summary.totalRecords.toLocaleString()}</p><p className="text-xs text-muted-foreground">Total Records</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Historical Hospital Data</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold">{summary.totalPatients.toLocaleString()}</p><p className="text-xs text-muted-foreground">Total Patients</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Historical Hospital Data</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold">{Math.round(summary.avgPatients).toLocaleString()}</p><p className="text-xs text-muted-foreground">Avg Patients</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Historical Hospital Data</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold">{summary.avgDoctors.toFixed(1)}</p><p className="text-xs text-muted-foreground">Avg Doctors</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Historical Hospital Data</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold">{summary.avgNurses.toFixed(1)}</p><p className="text-xs text-muted-foreground">Avg Nurses</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Historical Hospital Data</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold">{summary.avgBeds.toFixed(1)}</p><p className="text-xs text-muted-foreground">Avg Beds</p></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-xs text-muted-foreground">Historical Hospital Data</CardTitle></CardHeader>
            <CardContent><p className="text-xl font-bold">{summary.avgOpdRooms.toFixed(1)}</p><p className="text-xs text-muted-foreground">Avg OPD Rooms</p></CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Historical Outpatient Visits</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineChartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="patientCount" name="Patient Count" stroke="#4f46e5" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Historical Resource Availability</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={resourceData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" name="Average Available" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Hospital Operational Records</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 border-b font-medium">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-right">Patients</th>
                  <th className="px-4 py-3 text-right">Doctors</th>
                  <th className="px-4 py-3 text-right">Nurses</th>
                  <th className="px-4 py-3 text-right">Specialists</th>
                  <th className="px-4 py-3 text-right">Beds</th>
                  <th className="px-4 py-3 text-right">OPD Rooms</th>
                  <th className="px-4 py-3 text-right">Temperature</th>
                  <th className="px-4 py-3 text-right">Humidity</th>
                  <th className="px-4 py-3 text-right">Rainfall</th>
                  <th className="px-4 py-3 text-right">AQI</th>
                  <th className="px-4 py-3 text-right">PM2.5</th>
                  <th className="px-4 py-3 text-right">PM10</th>
                  <th className="px-4 py-3 text-center">Holiday</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50/50">
                    <td className="px-4 py-3 whitespace-nowrap">{row.date}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{row.department}</td>
                    <td className="px-4 py-3 text-right">{row.patientCount}</td>
                    <td className="px-4 py-3 text-right">{row.doctorsAvailable}</td>
                    <td className="px-4 py-3 text-right">{row.nursesAvailable}</td>
                    <td className="px-4 py-3 text-right">{row.specialistsAvailable}</td>
                    <td className="px-4 py-3 text-right">{row.bedsAvailable}</td>
                    <td className="px-4 py-3 text-right">{row.opdRoomsAvailable}</td>
                    <td className="px-4 py-3 text-right">{row.temperatureC}</td>
                    <td className="px-4 py-3 text-right">{row.humidity}</td>
                    <td className="px-4 py-3 text-right">{row.rainfallMm}</td>
                    <td className="px-4 py-3 text-right">{row.aqi}</td>
                    <td className="px-4 py-3 text-right">{row.pm25}</td>
                    <td className="px-4 py-3 text-right">{row.pm10}</td>
                    <td className="px-4 py-3 text-center">{row.holiday === 1 ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="flex items-center justify-between mt-4">
            <span className="text-sm text-gray-500">
              Showing page {page + 1} of {totalPages}
            </span>
            <div className="space-x-2">
              <Button variant="outline" size="sm" onClick={handlePrevPage} disabled={page === 0 || loading}>
                Previous
              </Button>
              <Button variant="outline" size="sm" onClick={handleNextPage} disabled={page >= totalPages - 1 || loading}>
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
