package com.civicfix.backend.dto;

import jakarta.validation.constraints.*;

public record ComplaintStatusRequest(

    @NotBlank(message = "Status is required")
    @Pattern(
        regexp = "SUBMITTED|UNDER_REVIEW|VERIFIED|REJECTED|ASSIGNED|IN_PROGRESS|COMPLETION_SUBMITTED|RESOLVED|CLOSED",
        message = "Invalid complaint status"
    )
    String status,

    @Size(max = 500, message = "Remarks cannot exceed 500 characters")
    String remarks

) {}