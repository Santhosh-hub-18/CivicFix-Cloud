package com.civicfix.backend.dto;

public record LoginResponse(
    Long userId,
    String fullName,
    String email,
    String role,
    String message
) {}