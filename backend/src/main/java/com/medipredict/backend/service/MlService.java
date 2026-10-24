package com.medipredict.backend.service;

import com.medipredict.backend.client.FastApiClient;
import org.springframework.stereotype.Service;

@Service
public class MlService {

    private final FastApiClient fastApiClient;

    public MlService(FastApiClient fastApiClient) {
        this.fastApiClient = fastApiClient;
    }

    public Object getHealth() {
        return fastApiClient.getHealth();
    }

    public Object getForecast(String department, String date) {
        return fastApiClient.getForecast(department, date);
    }

    public Object getAnomalies(String department, String anomalyLabel, String severity) {
        return fastApiClient.getAnomalies(department, anomalyLabel, severity);
    }

    public Object getResources(String department, String date) {
        return fastApiClient.getResources(department, date);
    }

    public Object getResourcePriority(String department, String priorityLevel) {
        return fastApiClient.getResourcePriority(department, priorityLevel);
    }

    public Object getDashboardSummary() {
        return fastApiClient.getDashboardSummary();
    }

    public Object getDepartments() {
        return fastApiClient.getDepartments();
    }
}
