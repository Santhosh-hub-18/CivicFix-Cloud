package com.civicfix.backend.dto;

import jakarta.validation.constraints.*;

public record FeedbackRequest(

    @NotNull(message = "Complaint ID is required")
    @Positive(message = "Invalid complaint ID")
    Long complaintId,

    @NotNull(message = "Rating is required")
    @Min(value = 1, message = "Minimum rating is 1")
    @Max(value = 5, message = "Maximum rating is 5")
    Integer rating,

    @Size(max = 500, message = "Feedback cannot exceed 500 characters")
    String comment

) {}