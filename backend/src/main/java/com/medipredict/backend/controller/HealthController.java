package com.medipredict.backend.controller;

import com.medipredict.backend.dto.HealthResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Simple health-check endpoint.
 *
 * GET /api/health
 * Response: { "status": "UP", "service": "MediPredict Backend" }
 */
@RestController
@CrossOrigin(origins = "*")
public class HealthController {

    @GetMapping("/")
    public ResponseEntity<java.util.Map<String, Object>> root() {
        return ResponseEntity.ok(java.util.Map.of(
            "status", "UP",
            "service", "MediPredict Backend API",
            "message", "Spring Boot Backend is running and connected to PostgreSQL database.",
            "frontendUrl", "http://localhost:5173",
            "healthCheck", "http://localhost:8080/api/health",
            "databaseData", "http://localhost:8080/api/hospital-data"
        ));
    }

    @GetMapping("/api/health")
    public ResponseEntity<HealthResponse> health() {
        return ResponseEntity.ok(new HealthResponse("UP", "MediPredict Backend"));
    }
}
