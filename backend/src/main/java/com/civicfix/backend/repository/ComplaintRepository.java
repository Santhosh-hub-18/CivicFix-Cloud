package com.civicfix.backend.repository;

import com.civicfix.backend.entity.Complaint;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    List<Complaint> findByCitizenId(Long citizenId);

    List<Complaint> findByDepartmentId(Long departmentId);

    List<Complaint> findByCategoryId(Long categoryId);

    List<Complaint> findByStatus(String status);

    List<Complaint> findByPriority(String priority);

    List<Complaint> findAllByOrderByCreatedAtDesc();

    List<Complaint> findByCitizenIdOrderByCreatedAtDesc(Long citizenId);

    List<Complaint> findByDepartmentIdAndStatus(
            Long departmentId, String status);

    long countByStatus(String status);

    long countByCitizenId(Long citizenId);

    long countByDepartmentId(Long departmentId);
}