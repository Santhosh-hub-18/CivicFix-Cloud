package com.civicfix.backend.repository;

import com.civicfix.backend.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    List<AuditLog> findByUserId(Long userId);

    List<AuditLog> findByAction(String action);

    List<AuditLog> findByEntityTypeAndEntityId(
            String entityType, Long entityId);

    List<AuditLog> findAllByOrderByCreatedAtDesc();
}