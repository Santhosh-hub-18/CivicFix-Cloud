package com.civicfix.backend.controller;

import com.civicfix.backend.dto.ApiResponse;
import com.civicfix.backend.service.PasswordRecoveryService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class PasswordRecoveryController {
    private final PasswordRecoveryService recovery;
    public PasswordRecoveryController(PasswordRecoveryService recovery) {this.recovery=recovery;}
    public record ForgotRequest(@NotBlank @Email @Size(max=254) String email) {}
    public record ResetRequest(@NotBlank @Size(min=43,max=43) String token,
            @NotBlank @Size(min=8,max=72) String password) {}

    @PostMapping("/forgot-password")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public ApiResponse<Void> forgot(@Valid @RequestBody ForgotRequest input,HttpServletRequest request) {
        recovery.request(input.email(),request.getRemoteAddr());
        return new ApiResponse<>(true,"If the account exists, recovery instructions will be sent.",null);
    }
    @PostMapping("/reset-password")
    public ApiResponse<Void> reset(@Valid @RequestBody ResetRequest input) {
        recovery.reset(input.token(),input.password());
        return new ApiResponse<>(true,"Password reset successfully. Sign in again.",null);
    }
}
