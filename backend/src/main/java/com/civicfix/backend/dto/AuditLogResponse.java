package com.civicfix.backend.dto;

import java.time.LocalDateTime;

public record AuditLogResponse(
        Long id,
        Long userId,
        String userName,
        String action,
        String entityType,
        Long entityId,
        String details,
        LocalDateTime createdAt
) {
}
