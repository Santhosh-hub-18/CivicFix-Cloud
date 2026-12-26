package com.civicfix.backend.dto;

import java.time.LocalDateTime;

public record CategoryResponse(
    Long id,
    String name,
    String description,
    Long departmentId,
    String departmentName,
    boolean active,
    LocalDateTime createdAt
) {}