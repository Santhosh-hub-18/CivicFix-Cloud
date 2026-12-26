
package com.civicfix.backend.dto;

import java.time.LocalDateTime;

public record ComplaintHistoryResponse(
        Long id,
        Long complaintId,
        String oldStatus,
        String newStatus,
        String remarks,
        LocalDateTime changedAt
) {
}
