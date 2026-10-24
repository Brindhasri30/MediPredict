package com.medipredict.backend.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(
        name = "hospital_daily_data",
        indexes = {
                @Index(name = "idx_department", columnList = "department"),
                @Index(name = "idx_date", columnList = "date"),
                @Index(name = "idx_dept_date", columnList = "department, date", unique = true)
        }
)
public class HospitalDailyData {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull
    @Column(name = "date", nullable = false)
    private LocalDate date;

    @NotNull
    @Column(name = "department", nullable = false)
    private String department;

    @NotNull
    @Min(0)
    @Column(name = "patient_count", nullable = false)
    private Integer patientCount;

    @Min(0)
    @Column(name = "doctors_available")
    private Integer doctorsAvailable;

    @Min(0)
    @Column(name = "nurses_available")
    private Integer nursesAvailable;

    @Min(0)
    @Column(name = "specialists_available")
    private Integer specialistsAvailable;

    @Min(0)
    @Column(name = "beds_available")
    private Integer bedsAvailable;

    @Min(0)
    @Column(name = "opd_rooms_available")
    private Integer opdRoomsAvailable;

    @Column(name = "temperature_c")
    private BigDecimal temperatureC;

    @Column(name = "humidity")
    private BigDecimal humidity;

    @Column(name = "rainfall_mm")
    private BigDecimal rainfallMm;

    @Column(name = "aqi")
    private Integer aqi;

    @Column(name = "pm25")
    private BigDecimal pm25;

    @Column(name = "pm10")
    private BigDecimal pm10;

    @Column(name = "holiday")
    private Integer holiday;

    @Column(name = "weekday")
    private Integer weekday;

    @Column(name = "\"month\"")
    private Integer month;

    @Column(name = "\"year\"")
    private Integer year;

    public HospitalDailyData() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }
    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }
    public Integer getPatientCount() { return patientCount; }
    public void setPatientCount(Integer patientCount) { this.patientCount = patientCount; }
    public Integer getDoctorsAvailable() { return doctorsAvailable; }
    public void setDoctorsAvailable(Integer doctorsAvailable) { this.doctorsAvailable = doctorsAvailable; }
    public Integer getNursesAvailable() { return nursesAvailable; }
    public void setNursesAvailable(Integer nursesAvailable) { this.nursesAvailable = nursesAvailable; }
    public Integer getSpecialistsAvailable() { return specialistsAvailable; }
    public void setSpecialistsAvailable(Integer specialistsAvailable) { this.specialistsAvailable = specialistsAvailable; }
    public Integer getBedsAvailable() { return bedsAvailable; }
    public void setBedsAvailable(Integer bedsAvailable) { this.bedsAvailable = bedsAvailable; }
    public Integer getOpdRoomsAvailable() { return opdRoomsAvailable; }
    public void setOpdRoomsAvailable(Integer opdRoomsAvailable) { this.opdRoomsAvailable = opdRoomsAvailable; }
    public BigDecimal getTemperatureC() { return temperatureC; }
    public void setTemperatureC(BigDecimal temperatureC) { this.temperatureC = temperatureC; }
    public BigDecimal getHumidity() { return humidity; }
    public void setHumidity(BigDecimal humidity) { this.humidity = humidity; }
    public BigDecimal getRainfallMm() { return rainfallMm; }
    public void setRainfallMm(BigDecimal rainfallMm) { this.rainfallMm = rainfallMm; }
    public Integer getAqi() { return aqi; }
    public void setAqi(Integer aqi) { this.aqi = aqi; }
    public BigDecimal getPm25() { return pm25; }
    public void setPm25(BigDecimal pm25) { this.pm25 = pm25; }
    public BigDecimal getPm10() { return pm10; }
    public void setPm10(BigDecimal pm10) { this.pm10 = pm10; }
    public Integer getHoliday() { return holiday; }
    public void setHoliday(Integer holiday) { this.holiday = holiday; }
    public Integer getWeekday() { return weekday; }
    public void setWeekday(Integer weekday) { this.weekday = weekday; }
    public Integer getMonth() { return month; }
    public void setMonth(Integer month) { this.month = month; }
    public Integer getYear() { return year; }
    public void setYear(Integer year) { this.year = year; }
}
