package com.medipredict.backend.controller;

import com.medipredict.backend.entity.PredictionResult;
import com.medipredict.backend.service.PredictionIntegrationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/ml")
@CrossOrigin(origins = "*") // For development
public class PredictionController {

    @Autowired
    private PredictionIntegrationService predictionService;

    @PostMapping("/predict")
    public ResponseEntity<?> generatePrediction(@RequestBody Map<String, String> request) {
        try {
            String dateStr = request.get("date");
            String department = request.get("department");

            if (dateStr == null || department == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Both date and department are required."));
            }

            LocalDate date = LocalDate.parse(dateStr);
            PredictionResult result = predictionService.generatePrediction(date, department);
            return ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to generate prediction: " + e.getMessage()));
        }
    }

    @PostMapping("/forecast/future")
    public ResponseEntity<?> generateFutureForecast(@RequestBody Map<String, Object> request) {
        try {
            String department = (String) request.get("department");
            String forecastDateStr = (String) request.get("forecastDate");
            if (forecastDateStr == null) {
                forecastDateStr = (String) request.get("forecast_date");
            }
            if (forecastDateStr == null) {
                forecastDateStr = (String) request.get("date");
            }

            if (department == null || forecastDateStr == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Both department and forecastDate are required."));
            }

            LocalDate forecastDate = LocalDate.parse(forecastDateStr);
            PredictionResult result = predictionService.generateFutureForecast(department, forecastDate, request);
            return ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(400).body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to generate future forecast: " + e.getMessage()));
        }
    }

    @PostMapping("/predict/explain")
    public ResponseEntity<?> explainPrediction(@RequestBody Map<String, Object> request) {
        try {
            Map<String, Object> explanation = predictionService.getPredictionExplanation(request);
            return ResponseEntity.ok(explanation);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to explain prediction: " + e.getMessage()));
        }
    }

    @GetMapping("/prediction-result")
    public ResponseEntity<?> getPredictionResult(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam String department) {
        
        return predictionService.getLatestPrediction(date, department)
                .map(res -> ResponseEntity.ok((Object) res))
                .orElseGet(() -> ResponseEntity.ok(Map.of("found", false)));
    }

}

