package com.medipredict.backend.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class MlExceptionHandler {

    @ExceptionHandler(MlServiceUnavailableException.class)
    public ResponseEntity<Map<String, String>> handleMlServiceUnavailable(MlServiceUnavailableException ex) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of("error", "ML service is currently unavailable"));
    }

    @ExceptionHandler(MlNotFoundException.class)
    public ResponseEntity<Map<String, String>> handleMlNotFound(MlNotFoundException ex) {
        String message = ex.getMessage();
        if (message == null || message.isBlank()) {
            message = "No matching records found.";
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("detail", message));
    }
}
