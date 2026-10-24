package com.medipredict.backend.repository;

import com.medipredict.backend.entity.PredictionResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface PredictionResultRepository extends JpaRepository<PredictionResult, Long> {
    
    // Custom query to fetch the latest prediction for a department and date
    Optional<PredictionResult> findTopByDateAndDepartmentOrderByCreatedAtDesc(LocalDate date, String department);
}
