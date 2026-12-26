package com.civicfix.backend.dto;

import java.time.LocalDateTime;

public record DepartmentResponse(
    Long id,
    String name,
    String description,
    String email,
    String phone,
    boolean active,
    LocalDateTime createdAt
) {}