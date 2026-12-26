package com.civicfix.backend.dto;

import jakarta.validation.constraints.*;

public record ComplaintRequest(

    @NotBlank(message = "Complaint title is required")
    @Size(max = 150, message = "Title cannot exceed 150 characters")
    String title,

    @NotBlank(message = "Description is required")
    @Size(max = 2000, message = "Description cannot exceed 2000 characters")
    String description,

    @NotNull(message = "Category is required")
    @Positive(message = "Invalid category ID")
    Long categoryId,

    @NotBlank(message = "Address is required")
    @Size(max = 255, message = "Address is too long")
    String address,

    @DecimalMin(value = "-90.0", message = "Invalid latitude")
    @DecimalMax(value = "90.0", message = "Invalid latitude")
    Double latitude,

    @DecimalMin(value = "-180.0", message = "Invalid longitude")
    @DecimalMax(value = "180.0", message = "Invalid longitude")
    Double longitude

) {}