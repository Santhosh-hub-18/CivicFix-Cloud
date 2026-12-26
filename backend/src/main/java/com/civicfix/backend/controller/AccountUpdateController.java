package com.civicfix.backend.controller;

import com.civicfix.backend.dto.ApiResponse;
import com.civicfix.backend.dto.UserResponse;
import com.civicfix.backend.service.AccountUpdateService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;
import java.security.Principal;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.context.SecurityContextHolder;

@RestController
public class AccountUpdateController {
    private final AccountUpdateService accounts;
    public AccountUpdateController(AccountUpdateService accounts) { this.accounts=accounts; }

    public record ProfileRequest(@NotBlank @Size(max=80) String fullName,
            @Pattern(regexp="^$|^[0-9]{10}$") String phone) {}
    public record PasswordRequest(@NotBlank @Size(max=72) String currentPassword,
            @NotBlank @Size(min=8,max=72) String newPassword) {}

    @PatchMapping("/api/users/me/profile")
    public ApiResponse<UserResponse> update(@Valid @RequestBody ProfileRequest request, Principal principal) {
        return new ApiResponse<>(true,"Profile updated",accounts.updateProfile(principal.getName(), request.fullName(), request.phone()));
    }

    @PostMapping("/api/auth/change-password")
    public ApiResponse<Void> change(@Valid @RequestBody PasswordRequest request, Principal principal, HttpServletRequest http) {
        accounts.changePassword(principal.getName(),request.currentPassword(),request.newPassword());
        if (http.getSession(false)!=null) http.getSession(false).invalidate();
        SecurityContextHolder.clearContext();
        return new ApiResponse<>(true,"Password changed. Sign in again.",null);
    }
}
