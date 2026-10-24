package com.medipredict.backend.exception;

public class MlNotFoundException extends RuntimeException {
    public MlNotFoundException(String message) {
        super(message);
    }
}
