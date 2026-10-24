package com.medipredict.backend.client;

import com.medipredict.backend.exception.MlNotFoundException;
import com.medipredict.backend.exception.MlServiceUnavailableException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

@Component
public class FastApiClient {

    private final RestClient restClient;

    public FastApiClient(@Value("${ml.service.url:http://localhost:8000}") String baseUrl) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(5000);
        requestFactory.setReadTimeout(5000);

        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .build();
    }

    public Object getHealth() {
        return executeGet("/health");
    }

    public Object getForecast(String department, String date) {
        UriComponentsBuilder builder = UriComponentsBuilder.fromPath("/api/forecast");
        if (department != null && !department.isBlank()) {
            builder.queryParam("department", department);
        }
        if (date != null && !date.isBlank()) {
            builder.queryParam("date", date);
        }
        return executeGet(builder.toUriString());
    }

    public Object getAnomalies(String department, String anomalyLabel, String severity) {
        UriComponentsBuilder builder = UriComponentsBuilder.fromPath("/api/anomalies");
        if (department != null && !department.isBlank()) {
            builder.queryParam("department", department);
        }
        if (anomalyLabel != null && !anomalyLabel.isBlank()) {
            builder.queryParam("anomaly_label", anomalyLabel);
        }
        if (severity != null && !severity.isBlank()) {
            builder.queryParam("severity", severity);
        }
        return executeGet(builder.toUriString());
    }

    public Object getResources(String department, String date) {
        UriComponentsBuilder builder = UriComponentsBuilder.fromPath("/api/resources");
        if (department != null && !department.isBlank()) {
            builder.queryParam("department", department);
        }
        if (date != null && !date.isBlank()) {
            builder.queryParam("date", date);
        }
        return executeGet(builder.toUriString());
    }

    public Object getResourcePriority(String department, String priorityLevel) {
        UriComponentsBuilder builder = UriComponentsBuilder.fromPath("/api/resource-priority");
        if (department != null && !department.isBlank()) {
            builder.queryParam("department", department);
        }
        if (priorityLevel != null && !priorityLevel.isBlank()) {
            builder.queryParam("priority_level", priorityLevel);
        }
        return executeGet(builder.toUriString());
    }

    public Object getDashboardSummary() {
        return executeGet("/api/dashboard-summary");
    }

    public Object getDepartments() {
        return executeGet("/api/departments");
    }

    private Object executeGet(String uri) {
        try {
            return restClient.get()
                    .uri(uri)
                    .accept(MediaType.APPLICATION_JSON)
                    .retrieve()
                    .body(Object.class);
        } catch (HttpClientErrorException.NotFound e) {
            throw new MlNotFoundException("No matching records found.");
        } catch (ResourceAccessException e) {
            throw new MlServiceUnavailableException("ML service is currently unavailable");
        } catch (HttpClientErrorException | HttpServerErrorException e) {
            if (e.getStatusCode().value() == 503) {
                throw new MlServiceUnavailableException("ML service is currently unavailable");
            }
            throw e;
        }
    }
}
