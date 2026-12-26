package com.civicfix.backend.dto;

import jakarta.validation.constraints.*;

public record DepartmentRequest(

    @NotBlank(message = "Department name is required")
    @Size(max = 100, message = "Department name is too long")
    String name,

    @Size(max = 255, message = "Description is too long")
    String description,

    @Email(message = "Invalid department email")
    @Size(max = 255, message = "Email is too long")
    String email,

    @Pattern(
        regexp = "^$|^[0-9]{10}$",
        message = "Phone number must contain 10 digits"
    )
    String phone

) {}