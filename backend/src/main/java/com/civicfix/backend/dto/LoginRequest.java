package com.civicfix.backend.dto;

import jakarta.validation.constraints.*;

public record LoginRequest(

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    @Size(max = 255, message = "Email is too long")
    String email,

    @NotBlank(message = "Password is required")
    @Size(max = 72, message = "Password is too long")
    String password

) {}