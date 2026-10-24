package com.medipredict.backend.controller;

import com.medipredict.backend.service.MlService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ml")
public class MlController {

    private final MlService mlService;

    public MlController(MlService mlService) {
        this.mlService = mlService;
    }

    @GetMapping("/health")
    public ResponseEntity<Object> getHealth() {
        return ResponseEntity.ok(mlService.getHealth());
    }

    @GetMapping("/forecast")
    public ResponseEntity<Object> getForecast(
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String date
    ) {
        return ResponseEntity.ok(mlService.getForecast(department, date));
    }

    @GetMapping("/anomalies")
    public ResponseEntity<Object> getAnomalies(
            @RequestParam(required = false) String department,
            @RequestParam(required = false, name = "anomaly_label") String anomalyLabel,
            @RequestParam(required = false) String severity
    ) {
        return ResponseEntity.ok(mlService.getAnomalies(department, anomalyLabel, severity));
    }

    @GetMapping("/resources")
    public ResponseEntity<Object> getResources(
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String date
    ) {
        return ResponseEntity.ok(mlService.getResources(department, date));
    }

    @GetMapping("/resource-priority")
    public ResponseEntity<Object> getResourcePriority(
            @RequestParam(required = false) String department,
            @RequestParam(required = false, name = "priority_level") String priorityLevel
    ) {
        return ResponseEntity.ok(mlService.getResourcePriority(department, priorityLevel));
    }

    @GetMapping("/dashboard-summary")
    public ResponseEntity<Object> getDashboardSummary() {
        return ResponseEntity.ok(mlService.getDashboardSummary());
    }

    @GetMapping("/departments")
    public ResponseEntity<Object> getDepartments() {
        return ResponseEntity.ok(mlService.getDepartments());
    }
}
