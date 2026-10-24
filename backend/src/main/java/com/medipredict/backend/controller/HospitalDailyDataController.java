package com.medipredict.backend.controller;

import com.medipredict.backend.entity.HospitalDailyData;
import com.medipredict.backend.service.HospitalDailyDataService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/hospital-data")
public class HospitalDailyDataController {

    private final HospitalDailyDataService service;

    public HospitalDailyDataController(HospitalDailyDataService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<Page<HospitalDailyData>> getHospitalData(
            @RequestParam(required = false) String department,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @PageableDefault(size = 50) Pageable pageable) {
        
        Page<HospitalDailyData> data = service.getHospitalData(department, startDate, endDate, pageable);
        return ResponseEntity.ok(data);
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getHospitalDataSummary(
            @RequestParam(required = false) String department,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        
        Map<String, Object> summary = service.getHospitalDataSummary(department, startDate, endDate);
        return ResponseEntity.ok(summary);
    }
}
