package com.medipredict.backend.dto;

/**
 * Response body for the GET /api/health endpoint.
 *
 * Java record — immutable, auto-generates constructor, getters,
 * equals, hashCode and toString. No Lombok needed.
 */
public record HealthResponse(String status, String service) {
}
