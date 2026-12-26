package com.civicfix.backend.service;

import com.civicfix.backend.dto.AuditLogResponse;
import com.civicfix.backend.entity.AuditLog;
import com.civicfix.backend.entity.User;
import com.civicfix.backend.repository.AuditLogRepository;
import com.civicfix.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public AuditLogService(
            AuditLogRepository auditLogRepository,
            UserRepository userRepository) {

        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
    }

    public void logAction(
            Long userId,
            String action,
            String entityType,
            Long entityId,
            String details) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found"));

        AuditLog auditLog = new AuditLog();

        auditLog.setUser(user);
        auditLog.setAction(action);
        auditLog.setEntityType(entityType);
        auditLog.setEntityId(entityId);
        auditLog.setDetails(details);

        auditLogRepository.save(auditLog);
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> getAllAuditLogs(
            Long adminId) {

        requireAdmin(adminId);

        return auditLogRepository
                .findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> getLogsByUser(
            Long adminId,
            Long userId) {

        requireAdmin(adminId);

        return auditLogRepository.findByUserId(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> getLogsByAction(
            Long adminId,
            String action) {

        requireAdmin(adminId);

        return auditLogRepository.findByAction(action)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> getLogsByEntity(
            Long adminId,
            String entityType,
            Long entityId) {

        requireAdmin(adminId);

        return auditLogRepository
                .findByEntityTypeAndEntityId(
                        entityType, entityId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private void requireAdmin(Long adminId) {

        User user = userRepository.findById(adminId)
                .orElseThrow(() -> new SecurityException(
                        "Access denied"));

        if (!"ADMIN".equals(user.getRole())) {
            throw new SecurityException("Access denied");
        }
    }

    private AuditLogResponse toResponse(AuditLog log) {

        return new AuditLogResponse(
                log.getId(),
                log.getUser() == null
                        ? null : log.getUser().getId(),
                log.getUser() == null
                        ? null : log.getUser().getFullName(),
                log.getAction(),
                log.getEntityType(),
                log.getEntityId(),
                log.getDetails(),
                log.getCreatedAt()
        );
    }
}