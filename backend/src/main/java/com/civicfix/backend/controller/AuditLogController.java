package com.civicfix.backend.controller;

import com.civicfix.backend.dto.ApiResponse;
import com.civicfix.backend.dto.AuditLogResponse;
import com.civicfix.backend.repository.UserRepository;
import com.civicfix.backend.service.AuditLogService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/audit-logs")
public class AuditLogController {

    private final AuditLogService auditLogService;
    private final UserRepository userRepository;

    public AuditLogController(
            AuditLogService auditLogService,
            UserRepository userRepository) {

        this.auditLogService = auditLogService;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ApiResponse<List<AuditLogResponse>> getAllLogs(
            Principal principal) {

        return new ApiResponse<>(
                true,
                "Audit logs retrieved successfully",
                auditLogService.getAllAuditLogs(
                        currentAdminId(principal))
        );
    }

    @GetMapping("/user/{userId}")
    public ApiResponse<List<AuditLogResponse>> getLogsByUser(
            @PathVariable Long userId,
            Principal principal) {

        return new ApiResponse<>(
                true,
                "User audit logs retrieved successfully",
                auditLogService.getLogsByUser(
                        currentAdminId(principal),
                        userId)
        );
    }

    @GetMapping("/action/{action}")
    public ApiResponse<List<AuditLogResponse>> getLogsByAction(
            @PathVariable String action,
            Principal principal) {

        return new ApiResponse<>(
                true,
                "Action audit logs retrieved successfully",
                auditLogService.getLogsByAction(
                        currentAdminId(principal),
                        action)
        );
    }

    @GetMapping("/entity/{entityType}/{entityId}")
    public ApiResponse<List<AuditLogResponse>> getLogsByEntity(
            @PathVariable String entityType,
            @PathVariable Long entityId,
            Principal principal) {

        return new ApiResponse<>(
                true,
                "Entity audit logs retrieved successfully",
                auditLogService.getLogsByEntity(
                        currentAdminId(principal),
                        entityType,
                        entityId)
        );
    }

    private Long currentAdminId(Principal principal) {

        if (principal == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required");
        }

        return userRepository.findByEmail(principal.getName())
                .filter(user -> "ADMIN".equals(user.getRole()))
                .map(user -> user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Administrator access required"));
    }
}