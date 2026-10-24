package com.medipredict.backend.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import jakarta.annotation.PostConstruct;

/**
 * Validates that required database environment variables are present
 * at startup and logs a sanitised connection summary.
 */
@Configuration
public class DatabaseConfig {

    private static final Logger log = LoggerFactory.getLogger(DatabaseConfig.class);

    @Value("${spring.datasource.url}")
    private String datasourceUrl;

    @Value("${spring.datasource.username}")
    private String datasourceUsername;

    @PostConstruct
    public void logConnectionInfo() {
        log.info("=======================================================");
        log.info("  MediPredict - Database Configuration");
        log.info("  URL      : {}", datasourceUrl);
        log.info("  Username : {}", datasourceUsername);
        log.info("  Password : [PROTECTED]");
        log.info("=======================================================");
    }
}
