package com.civicfix.backend.dto;

import java.time.LocalDateTime;

public record ComplaintResponse(
    Long id,
    String title,
    String description,
    Long citizenId,
    String citizenName,
    Long categoryId,
    String categoryName,
    Long departmentId,
    String departmentName,
    String address,
    Double latitude,
    Double longitude,
    String status,
    String priority,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}