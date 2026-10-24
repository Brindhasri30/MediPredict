package com.medipredict.backend.config;

import com.medipredict.backend.entity.HospitalDailyData;
import com.medipredict.backend.repository.HospitalDailyDataRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.FileReader;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Component
@ConditionalOnProperty(name = "app.import-data.enabled", havingValue = "true")
public class DataImportRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataImportRunner.class);

    private final HospitalDailyDataRepository repository;

    public DataImportRunner(HospitalDailyDataRepository repository) {
        this.repository = repository;
    }

    @Override
    public void run(String... args) throws Exception {
        if (repository.count() > 0) {
            log.info("Database already contains records. Skipping data import.");
            return;
        }

        log.info("Starting data import from CSV...");

        String csvFilePath = "../dataset/MediPredict_hospital_outpatient_dataset.csv";
        List<HospitalDailyData> records = new ArrayList<>();

        try (BufferedReader br = new BufferedReader(new FileReader(csvFilePath))) {
            String headerLine = br.readLine(); // Skip header
            if (headerLine == null) {
                log.warn("CSV file is empty");
                return;
            }

            String line;
            while ((line = br.readLine()) != null) {
                String[] values = line.split(",");
                if (values.length < 18) continue;

                HospitalDailyData data = new HospitalDailyData();
                data.setDate(LocalDate.parse(values[0]));
                data.setDepartment(values[1]);
                data.setPatientCount(Integer.parseInt(values[2]));
                data.setDoctorsAvailable(Integer.parseInt(values[3]));
                data.setNursesAvailable(Integer.parseInt(values[4]));
                data.setSpecialistsAvailable(Integer.parseInt(values[5]));
                data.setBedsAvailable(Integer.parseInt(values[6]));
                data.setOpdRoomsAvailable(Integer.parseInt(values[7]));
                data.setTemperatureC(new BigDecimal(values[8]));
                data.setHumidity(new BigDecimal(values[9]));
                data.setRainfallMm(new BigDecimal(values[10]));
                data.setAqi(Integer.parseInt(values[11]));
                data.setPm25(new BigDecimal(values[12]));
                data.setPm10(new BigDecimal(values[13]));
                data.setHoliday(Integer.parseInt(values[14]));
                data.setWeekday(Integer.parseInt(values[15]));
                data.setMonth(Integer.parseInt(values[16]));
                data.setYear(Integer.parseInt(values[17]));

                records.add(data);
            }

            repository.saveAll(records);
            log.info("Successfully imported {} records.", records.size());

        } catch (Exception e) {
            log.error("Failed to import data: {}", e.getMessage(), e);
        }
    }
}
