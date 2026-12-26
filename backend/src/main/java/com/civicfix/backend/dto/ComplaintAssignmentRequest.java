package com.civicfix.backend.dto;

import jakarta.validation.constraints.*;

public record ComplaintAssignmentRequest(

    @NotNull(message = "Department is required")
    @Positive(message = "Invalid department ID")
    Long departmentId,

    @NotBlank(message = "Priority is required")
    @Pattern(
        regexp = "LOW|MEDIUM|HIGH|URGENT",
        message = "Invalid priority"
    )
    String priority,

    @Size(max = 500, message = "Remarks cannot exceed 500 characters")
    String remarks

) {}