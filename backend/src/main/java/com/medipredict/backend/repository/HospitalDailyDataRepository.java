package com.medipredict.backend.repository;

import com.medipredict.backend.entity.HospitalDailyData;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;
import java.util.List;

@Repository
public interface HospitalDailyDataRepository extends JpaRepository<HospitalDailyData, Long> {
    Page<HospitalDailyData> findByDepartment(String department, Pageable pageable);

    Page<HospitalDailyData> findByDate(LocalDate date, Pageable pageable);

    Page<HospitalDailyData> findByDateBetween(LocalDate startDate, LocalDate endDate, Pageable pageable);

    Page<HospitalDailyData> findByDepartmentAndDateBetween(String department, LocalDate startDate, LocalDate endDate, Pageable pageable);

    @Query("SELECT new map(" +
           "COUNT(h) as totalRecords, " +
           "SUM(h.patientCount) as totalPatients, " +
           "AVG(h.patientCount) as avgPatients, " +
           "AVG(h.doctorsAvailable) as avgDoctors, " +
           "AVG(h.nursesAvailable) as avgNurses, " +
           "AVG(h.bedsAvailable) as avgBeds, " +
           "AVG(h.opdRoomsAvailable) as avgOpdRooms) " +
           "FROM HospitalDailyData h " +
           "WHERE (:department IS NULL OR h.department = :department) " +
           "AND (cast(:startDate as date) IS NULL OR h.date >= :startDate) " +
           "AND (cast(:endDate as date) IS NULL OR h.date <= :endDate)")
    java.util.Map<String, Object> getSummaryStats(
            @org.springframework.data.repository.query.Param("department") String department,
            @org.springframework.data.repository.query.Param("startDate") LocalDate startDate,
            @org.springframework.data.repository.query.Param("endDate") LocalDate endDate);

    // Find by exact date and department
    Optional<HospitalDailyData> findByDateAndDepartment(LocalDate date, String department);

    // Find historical records strictly before date ordered by date ascending
    List<HospitalDailyData> findByDepartmentAndDateLessThanOrderByDateAsc(String department, LocalDate date);
}
