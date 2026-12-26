package com.civicfix.backend.dto;

import jakarta.validation.constraints.*;

public record CategoryRequest(

    @NotBlank(message = "Category name is required")
    @Size(max = 100, message = "Category name is too long")
    String name,

    @Size(max = 255, message = "Description is too long")
    String description,

    @NotNull(message = "Department is required")
    @Positive(message = "Invalid department ID")
    Long departmentId

) {}