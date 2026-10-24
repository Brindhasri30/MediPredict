package com.medipredict.backend.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "prediction_results")
public class PredictionResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private LocalDate date;

    @Column(nullable = false, length = 100)
    private String department;

    @Column(name = "actual_patient_count")
    private Integer actualPatientCount;

    @Column(name = "predicted_patient_count", nullable = false)
    private Integer predictedPatientCount;

    @Column(name = "prediction_error")
    private Integer predictionError;

    @Column(name = "anomaly_label", length = 50)
    private String anomalyLabel;

    @Column(length = 50)
    private String severity;

    @Column(name = "required_doctors")
    private Integer requiredDoctors;

    @Column(name = "required_nurses")
    private Integer requiredNurses;

    @Column(name = "required_specialists")
    private Integer requiredSpecialists;

    @Column(name = "required_beds")
    private Integer requiredBeds;

    @Column(name = "required_opd_rooms")
    private Integer requiredOpdRooms;

    @Column(name = "forecast_type", length = 50)
    private String forecastType = "HISTORICAL";

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Transient
    private Object shapExplanation;

    public PredictionResult() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }
    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }
    public Integer getActualPatientCount() { return actualPatientCount; }
    public void setActualPatientCount(Integer actualPatientCount) { this.actualPatientCount = actualPatientCount; }
    public Integer getPredictedPatientCount() { return predictedPatientCount; }
    public void setPredictedPatientCount(Integer predictedPatientCount) { this.predictedPatientCount = predictedPatientCount; }
    public Integer getPredictionError() { return predictionError; }
    public void setPredictionError(Integer predictionError) { this.predictionError = predictionError; }
    public String getAnomalyLabel() { return anomalyLabel; }
    public void setAnomalyLabel(String anomalyLabel) { this.anomalyLabel = anomalyLabel; }
    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }
    public Integer getRequiredDoctors() { return requiredDoctors; }
    public void setRequiredDoctors(Integer requiredDoctors) { this.requiredDoctors = requiredDoctors; }
    public Integer getRequiredNurses() { return requiredNurses; }
    public void setRequiredNurses(Integer requiredNurses) { this.requiredNurses = requiredNurses; }
    public Integer getRequiredSpecialists() { return requiredSpecialists; }
    public void setRequiredSpecialists(Integer requiredSpecialists) { this.requiredSpecialists = requiredSpecialists; }
    public Integer getRequiredBeds() { return requiredBeds; }
    public void setRequiredBeds(Integer requiredBeds) { this.requiredBeds = requiredBeds; }
    public Integer getRequiredOpdRooms() { return requiredOpdRooms; }
    public void setRequiredOpdRooms(Integer requiredOpdRooms) { this.requiredOpdRooms = requiredOpdRooms; }
    public String getForecastType() { return forecastType; }
    public void setForecastType(String forecastType) { this.forecastType = forecastType; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public Object getShapExplanation() { return shapExplanation; }
    public void setShapExplanation(Object shapExplanation) { this.shapExplanation = shapExplanation; }
}

