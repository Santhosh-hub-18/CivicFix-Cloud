package com.civicfix.backend.dto;

import java.time.LocalDateTime;

public record UserResponse(
    Long id,
    String fullName,
    String email,
    String phone,
    String role,
    Long departmentId,
    LocalDateTime createdAt
) {}