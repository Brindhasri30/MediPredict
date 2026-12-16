package com.medipredict.backend.service;

import com.medipredict.backend.entity.HospitalDailyData;
import com.medipredict.backend.entity.PredictionResult;
import com.medipredict.backend.repository.HospitalDailyDataRepository;
import com.medipredict.backend.repository.PredictionResultRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@Service
public class PredictionIntegrationService {

    @Autowired
    private HospitalDailyDataRepository hospitalDailyDataRepository;

    @Autowired
    private PredictionResultRepository predictionResultRepository;

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${fastapi.url:http://localhost:8000}")
    private String fastApiUrl;

    public PredictionResult generatePrediction(LocalDate date, String department) {
        // 1. Check if hospital operational data exists for the requested date and department
        Optional<HospitalDailyData> dataOpt = hospitalDailyDataRepository.findByDateAndDepartment(date, department);
        if (dataOpt.isEmpty()) {
            return generateFutureForecast(department, date);
        }
        HospitalDailyData data = dataOpt.get();


        // 2. Prepare payload for FastAPI
        Map<String, Object> requestPayload = new HashMap<>();
        requestPayload.put("date", data.getDate().toString());
        requestPayload.put("department", data.getDepartment());
        requestPayload.put("doctors_available", data.getDoctorsAvailable());
        requestPayload.put("nurses_available", data.getNursesAvailable());
        requestPayload.put("specialists_available", data.getSpecialistsAvailable());
        requestPayload.put("beds_available", data.getBedsAvailable());
        requestPayload.put("opd_rooms_available", data.getOpdRoomsAvailable());
        requestPayload.put("temperature_c", data.getTemperatureC());
        requestPayload.put("humidity", data.getHumidity());
        requestPayload.put("rainfall_mm", data.getRainfallMm());
        requestPayload.put("aqi", data.getAqi());
        requestPayload.put("pm25", data.getPm25());
        requestPayload.put("pm10", data.getPm10());
        requestPayload.put("holiday", data.getHoliday());
        requestPayload.put("weekday", data.getWeekday());
        requestPayload.put("month", data.getMonth());
        requestPayload.put("year", data.getYear());
        
        // Include actual_patient_count to allow FastAPI to compute anomaly/error
        requestPayload.put("actual_patient_count", data.getPatientCount());

        // 3. Call FastAPI /api/predict
        String endpoint = fastApiUrl + "/api/predict";
        ResponseEntity<Map> response;
        try {
            response = restTemplate.postForEntity(endpoint, requestPayload, Map.class);
        } catch (Exception e) {
            throw new RuntimeException("Failed to connect to FastAPI Prediction Service: " + e.getMessage(), e);
        }

        if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
            throw new RuntimeException("Prediction failed with status: " + response.getStatusCode());
        }

        Map<String, Object> resBody = response.getBody();

        // 4. Save result to database
        PredictionResult result = new PredictionResult();
        result.setDate(date);
        result.setDepartment(department);
        
        if (resBody.containsKey("actual_patient_count") && resBody.get("actual_patient_count") != null) {
            result.setActualPatientCount(((Number) resBody.get("actual_patient_count")).intValue());
        }
        
        result.setPredictedPatientCount(((Number) resBody.get("predicted_patient_count")).intValue());
        
        if (resBody.containsKey("prediction_error") && resBody.get("prediction_error") != null) {
            result.setPredictionError(((Number) resBody.get("prediction_error")).intValue());
        }
        
        if (resBody.containsKey("anomaly_label") && resBody.get("anomaly_label") != null) {
            result.setAnomalyLabel((String) resBody.get("anomaly_label"));
        }
        
        if (resBody.containsKey("severity") && resBody.get("severity") != null) {
            result.setSeverity((String) resBody.get("severity"));
        }

        if (resBody.containsKey("required_doctors") && resBody.get("required_doctors") != null) {
            result.setRequiredDoctors(((Number) resBody.get("required_doctors")).intValue());
            result.setRequiredNurses(((Number) resBody.get("required_nurses")).intValue());
            result.setRequiredSpecialists(((Number) resBody.get("required_specialists")).intValue());
            result.setRequiredBeds(((Number) resBody.get("required_beds")).intValue());
            result.setRequiredOpdRooms(((Number) resBody.get("required_opd_rooms")).intValue());
        }

        if (resBody.containsKey("shap_explanation")) {
            result.setShapExplanation(resBody.get("shap_explanation"));
        }

        return predictionResultRepository.save(result);
    }

    public PredictionResult generateFutureForecast(String department, LocalDate forecastDate) {
        return generateFutureForecast(department, forecastDate, new HashMap<>());
    }

    public PredictionResult generateFutureForecast(String department, LocalDate forecastDate, Map<String, Object> targetInputs) {
        if (department == null || forecastDate == null) {
            throw new IllegalArgumentException("Both department and forecastDate are required.");
        }

        // 1. Retrieve historical data for department prior to forecastDate from PostgreSQL
        java.util.List<HospitalDailyData> historicalData = hospitalDailyDataRepository.findByDepartmentAndDateLessThanOrderByDateAsc(department, forecastDate);
        if (historicalData == null || historicalData.isEmpty()) {
            throw new IllegalArgumentException("Insufficient historical data to generate this forecast for department " + department + " prior to " + forecastDate + ".");
        }

        // Use last known record as fallback defaults if specific inputs not provided
        HospitalDailyData latest = historicalData.get(historicalData.size() - 1);

        Map<String, Object> requestPayload = new HashMap<>();
        requestPayload.put("department", department);
        requestPayload.put("forecast_date", forecastDate.toString());

        requestPayload.put("doctors_available", targetInputs.getOrDefault("doctorsAvailable", targetInputs.getOrDefault("doctors_available", latest.getDoctorsAvailable())));
        requestPayload.put("nurses_available", targetInputs.getOrDefault("nursesAvailable", targetInputs.getOrDefault("nurses_available", latest.getNursesAvailable())));
        requestPayload.put("specialists_available", targetInputs.getOrDefault("specialistsAvailable", targetInputs.getOrDefault("specialists_available", latest.getSpecialistsAvailable())));
        requestPayload.put("beds_available", targetInputs.getOrDefault("bedsAvailable", targetInputs.getOrDefault("beds_available", latest.getBedsAvailable())));
        requestPayload.put("opd_rooms_available", targetInputs.getOrDefault("opdRoomsAvailable", targetInputs.getOrDefault("opd_rooms_available", latest.getOpdRoomsAvailable())));

        requestPayload.put("temperature_c", targetInputs.getOrDefault("temperatureC", targetInputs.getOrDefault("temperature_c", latest.getTemperatureC())));
        requestPayload.put("humidity", targetInputs.getOrDefault("humidity", targetInputs.getOrDefault("humidity", latest.getHumidity())));
        requestPayload.put("rainfall_mm", targetInputs.getOrDefault("rainfallMm", targetInputs.getOrDefault("rainfall_mm", latest.getRainfallMm())));
        requestPayload.put("aqi", targetInputs.getOrDefault("aqi", targetInputs.getOrDefault("aqi", latest.getAqi())));
        requestPayload.put("pm25", targetInputs.getOrDefault("pm25", targetInputs.getOrDefault("pm25", latest.getPm25())));
        requestPayload.put("pm10", targetInputs.getOrDefault("pm10", targetInputs.getOrDefault("pm10", latest.getPm10())));
        requestPayload.put("holiday", targetInputs.getOrDefault("holiday", latest.getHoliday()));

        // 2. Prepare history payload for FastAPI /api/forecast/future
        java.util.List<Map<String, Object>> historyList = new java.util.ArrayList<>();
        for (HospitalDailyData h : historicalData) {
            Map<String, Object> hMap = new HashMap<>();
            hMap.put("date", h.getDate().toString());
            hMap.put("department", h.getDepartment());
            hMap.put("patient_count", h.getPatientCount());
            hMap.put("doctors_available", h.getDoctorsAvailable());
            hMap.put("nurses_available", h.getNursesAvailable());
            hMap.put("specialists_available", h.getSpecialistsAvailable());
            hMap.put("beds_available", h.getBedsAvailable());
            hMap.put("opd_rooms_available", h.getOpdRoomsAvailable());
            hMap.put("temperature_c", h.getTemperatureC());
            hMap.put("humidity", h.getHumidity());
            hMap.put("rainfall_mm", h.getRainfallMm());
            hMap.put("aqi", h.getAqi());
            hMap.put("pm25", h.getPm25());
            hMap.put("pm10", h.getPm10());
            hMap.put("holiday", h.getHoliday());
            hMap.put("weekday", h.getWeekday());
            hMap.put("month", h.getMonth());
            hMap.put("year", h.getYear());
            historyList.add(hMap);
        }

        requestPayload.put("history", historyList);

        // 3. Call FastAPI /api/forecast/future
        String endpoint = fastApiUrl + "/api/forecast/future";
        ResponseEntity<Map> response;
        try {
            response = restTemplate.postForEntity(endpoint, requestPayload, Map.class);
        } catch (Exception e) {
            throw new RuntimeException("Forecasting service is currently unavailable: " + e.getMessage(), e);
        }

        if (!response.getStatusCode().is2xxSuccessful() || response.getBody() == null) {
            throw new RuntimeException("Forecast failed with status: " + response.getStatusCode());
        }

        Map<String, Object> resBody = response.getBody();

        // 4. Save result to database
        PredictionResult result = new PredictionResult();
        result.setDate(forecastDate);
        result.setDepartment(department);
        result.setForecastType("FUTURE");
        result.setActualPatientCount(null); // Explicitly null for future dates

        if (resBody.containsKey("predicted_patient_count") && resBody.get("predicted_patient_count") != null) {
            result.setPredictedPatientCount(((Number) resBody.get("predicted_patient_count")).intValue());
        }

        result.setPredictionError(null);
        result.setAnomalyLabel((String) resBody.getOrDefault("anomaly_label", "NOT AVAILABLE UNTIL ACTUAL DATA IS RECORDED"));
        result.setSeverity((String) resBody.getOrDefault("severity", "NOT AVAILABLE UNTIL ACTUAL DATA IS RECORDED"));

        if (resBody.containsKey("required_doctors") && resBody.get("required_doctors") != null) {
            result.setRequiredDoctors(((Number) resBody.get("required_doctors")).intValue());
            result.setRequiredNurses(((Number) resBody.get("required_nurses")).intValue());
            result.setRequiredSpecialists(((Number) resBody.get("required_specialists")).intValue());
            result.setRequiredBeds(((Number) resBody.get("required_beds")).intValue());
            result.setRequiredOpdRooms(((Number) resBody.get("required_opd_rooms")).intValue());
        }

        if (resBody.containsKey("shap_explanation")) {
            result.setShapExplanation(resBody.get("shap_explanation"));
        }

        return predictionResultRepository.save(result);
    }

    public Map<String, Object> getPredictionExplanation(Map<String, Object> requestPayload) {
        String endpoint = fastApiUrl + "/api/predict/explain";
        try {
            // Enrich payload with recorded database environmental variables if available
            String dateStr = (String) requestPayload.get("date");
            if (dateStr == null) {
                dateStr = (String) requestPayload.get("forecast_date");
            }
            String department = (String) requestPayload.get("department");

            if (dateStr != null && department != null && !requestPayload.containsKey("temperature_c")) {
                try {
                    LocalDate date = LocalDate.parse(dateStr);
                    Optional<HospitalDailyData> dataOpt = hospitalDailyDataRepository.findByDateAndDepartment(date, department);
                    if (dataOpt.isPresent()) {
                        HospitalDailyData data = dataOpt.get();
                        requestPayload.put("temperature_c", data.getTemperatureC());
                        requestPayload.put("humidity", data.getHumidity());
                        requestPayload.put("rainfall_mm", data.getRainfallMm());
                        requestPayload.put("aqi", data.getAqi());
                        requestPayload.put("pm25", data.getPm25());
                        requestPayload.put("pm10", data.getPm10());
                        requestPayload.put("holiday", data.getHoliday());
                        requestPayload.put("weekday", data.getWeekday());
                        requestPayload.put("month", data.getMonth());
                        requestPayload.put("year", data.getYear());
                    }
                } catch (Exception ignored) {
                }
            }

            ResponseEntity<Map> response = restTemplate.postForEntity(endpoint, requestPayload, Map.class);
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return response.getBody();
            } else {
                throw new RuntimeException("Failed to retrieve SHAP explanation from ML service.");
            }
        } catch (Exception e) {
            throw new RuntimeException("SHAP explanation service error: " + e.getMessage(), e);
        }
    }

    public Optional<PredictionResult> getLatestPrediction(LocalDate date, String department) {
        return predictionResultRepository.findTopByDateAndDepartmentOrderByCreatedAtDesc(date, department);
    }

}
