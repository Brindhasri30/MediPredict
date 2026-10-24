package com.medipredict.backend.service;

import com.medipredict.backend.entity.HospitalDailyData;
import com.medipredict.backend.repository.HospitalDailyDataRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Map;

@Service
public class HospitalDailyDataService {

    private final HospitalDailyDataRepository repository;

    public HospitalDailyDataService(HospitalDailyDataRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public Page<HospitalDailyData> getHospitalData(String department, LocalDate startDate, LocalDate endDate, Pageable pageable) {
        if (department != null && startDate != null && endDate != null) {
            return repository.findByDepartmentAndDateBetween(department, startDate, endDate, pageable);
        } else if (department != null) {
            return repository.findByDepartment(department, pageable);
        } else if (startDate != null && endDate != null) {
            return repository.findByDateBetween(startDate, endDate, pageable);
        } else {
            return repository.findAll(pageable);
        }
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getHospitalDataSummary(String department, LocalDate startDate, LocalDate endDate) {
        return repository.getSummaryStats(department, startDate, endDate);
    }
}
