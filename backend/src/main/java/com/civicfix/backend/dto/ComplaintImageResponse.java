
package com.civicfix.backend.dto;

import java.time.LocalDateTime;

public record ComplaintImageResponse(
        Long id,
        Long complaintId,
        String imageUrl,
        String imageType,
        LocalDateTime uploadedAt
) {
}
