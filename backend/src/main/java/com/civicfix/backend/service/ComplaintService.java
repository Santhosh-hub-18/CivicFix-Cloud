package com.civicfix.backend.service;

import com.civicfix.backend.dto.ComplaintRequest;
import com.civicfix.backend.dto.ComplaintResponse;
import com.civicfix.backend.dto.ComplaintStatusRequest;
import com.civicfix.backend.dto.ComplaintAssignmentRequest;
import com.civicfix.backend.dto.ComplaintHistoryResponse;

import com.civicfix.backend.entity.Complaint;
import com.civicfix.backend.entity.User;
import com.civicfix.backend.entity.Category;
import com.civicfix.backend.entity.Department;

import com.civicfix.backend.repository.ComplaintRepository;
import com.civicfix.backend.repository.UserRepository;
import com.civicfix.backend.repository.CategoryRepository;
import com.civicfix.backend.repository.DepartmentRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
@Transactional
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final DepartmentRepository departmentRepository;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;
    private final ComplaintHistoryService complaintHistoryService;

    public ComplaintService(
            ComplaintRepository complaintRepository,
            UserRepository userRepository,
            CategoryRepository categoryRepository,
            DepartmentRepository departmentRepository,
            NotificationService notificationService,
            AuditLogService auditLogService,
            ComplaintHistoryService complaintHistoryService) {

        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.departmentRepository = departmentRepository;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
        this.complaintHistoryService = complaintHistoryService;
    }

    public ComplaintResponse createComplaint(
            Long citizenId,
            ComplaintRequest request) {

        User citizen = findUser(citizenId);

        if (!"CITIZEN".equals(citizen.getRole())) {
            throw new SecurityException(
                    "Only citizens can submit complaints");
        }

        if (request.title() == null ||
                request.title().isBlank()) {

            throw new IllegalArgumentException(
                    "Complaint title is required");
        }

        if (request.description() == null ||
                request.description().isBlank()) {

            throw new IllegalArgumentException(
                    "Complaint description is required");
        }

        Category category = categoryRepository
                .findById(request.categoryId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Category not found"));

        if (!category.isActive() ||
                !category.getDepartment().isActive()) {

            throw new IllegalArgumentException(
                    "Category is unavailable");
        }

        Complaint complaint = new Complaint();

        complaint.setCitizen(citizen);
        complaint.setCategory(category);
        complaint.setTitle(request.title().trim());
        complaint.setDescription(request.description());
        complaint.setAddress(request.address());
        complaint.setLatitude(request.latitude());
        complaint.setLongitude(request.longitude());
        complaint.setStatus("SUBMITTED");
        complaint.setPriority("MEDIUM");

        Complaint saved = complaintRepository.save(complaint);
        complaintHistoryService.recordHistory(
                saved,
                citizen,
                null,
                "SUBMITTED",
                "Complaint submitted by citizen");

        notificationService.createNotification(
                citizenId,
                saved.getId(),
                "Complaint submitted",
                "Your complaint has been submitted successfully");

        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ComplaintResponse> getAllComplaints(Long adminId) {

        requireAdmin(adminId);

        return complaintRepository
                .findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ComplaintResponse> getCitizenComplaints(
            Long citizenId) {

        return complaintRepository
                .findByCitizenIdOrderByCreatedAtDesc(citizenId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ComplaintResponse> getDepartmentComplaints(
            Long userId) {

        User user = findUser(userId);

        if (!"DEPARTMENT".equals(user.getRole()) ||
                user.getDepartment() == null) {

            throw new SecurityException("Access denied");
        }

        return complaintRepository
                .findByDepartmentId(user.getDepartment().getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ComplaintResponse getComplaintById(
            Long complaintId,
            Long userId) {

        Complaint complaint = findComplaint(complaintId);
        User user = findUser(userId);

        boolean allowed = "ADMIN".equals(user.getRole())
                || complaint.getCitizen().getId().equals(userId)
                || belongsToDepartment(user, complaint);

        if (!allowed) {
            throw new SecurityException("Access denied");
        }

        return toResponse(complaint);
    }

    public ComplaintResponse assignComplaint(
            Long complaintId,
            Long adminId,
            ComplaintAssignmentRequest request) {

        requireAdmin(adminId);

        Complaint complaint = findComplaint(complaintId);

        if (!"VERIFIED".equals(complaint.getStatus())) {

            throw new IllegalArgumentException(
                    "Complaint must be verified before assignment");
        }

        Department department = departmentRepository
                .findById(request.departmentId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Department not found"));

        if (!department.isActive()) {
            throw new IllegalArgumentException(
                    "Department is inactive");
        }

        if (request.priority() == null ||
                !Set.of("LOW", "MEDIUM", "HIGH", "URGENT")
                        .contains(request.priority())) {

            throw new IllegalArgumentException("Invalid priority");
        }

        complaint.setDepartment(department);
        complaint.setPriority(request.priority());
        complaint.setStatus("ASSIGNED");

        Complaint saved = complaintRepository.save(complaint);
        complaintHistoryService.recordHistory(
                saved,
                findUser(adminId),
                "VERIFIED",
                "ASSIGNED",
                request.remarks());

        notificationService.createNotification(
                saved.getCitizen().getId(),
                saved.getId(),
                "Complaint assigned",
                "Your complaint has been assigned to "
                        + department.getName());

        notifyDepartmentStaff(saved, "Complaint assigned",
                "Complaint #" + saved.getId() + " has been assigned to your department.");

        auditLogService.logAction(
                adminId,
                "ASSIGN_COMPLAINT",
                "COMPLAINT",
                complaintId,
                request.remarks());

        return toResponse(saved);
    }

    public ComplaintResponse updateStatus(
            Long complaintId,
            Long userId,
            ComplaintStatusRequest request) {

        Complaint complaint = findComplaint(complaintId);
        User user = findUser(userId);

        String currentStatus = complaint.getStatus();
        String newStatus = request.status();

        if (newStatus == null) {
            throw new IllegalArgumentException(
                    "Status is required");
        }

        boolean allowed = false;

        if ("ADMIN".equals(user.getRole())) {

            allowed = switch (currentStatus) {

                case "SUBMITTED" ->
                    newStatus.equals("UNDER_REVIEW");

                case "UNDER_REVIEW" ->
                    Set.of("VERIFIED", "REJECTED")
                            .contains(newStatus);

                case "COMPLETION_SUBMITTED" ->
                    Set.of("RESOLVED", "IN_PROGRESS")
                            .contains(newStatus);

                case "RESOLVED" ->
                    newStatus.equals("CLOSED");

                default -> false;
            };

        } else if (belongsToDepartment(user, complaint)) {

            allowed = switch (currentStatus) {

                case "ASSIGNED" ->
                    newStatus.equals("IN_PROGRESS");

                case "IN_PROGRESS" ->
                    newStatus.equals("COMPLETION_SUBMITTED")
                    || (newStatus.equals("IN_PROGRESS")
                        && request.remarks() != null
                        && !request.remarks().isBlank());

                default -> false;
            };
        }

        if (!allowed) {

            throw new IllegalArgumentException(
                    "Status transition is not permitted");
        }

        complaint.setStatus(newStatus);

        Complaint saved = complaintRepository.save(complaint);
        complaintHistoryService.recordHistory(
                saved,
                findUser(userId),
                currentStatus,
                newStatus,
                request.remarks());

        boolean progressNote = currentStatus.equals("IN_PROGRESS")
                && newStatus.equals("IN_PROGRESS");

        notificationService.createNotification(
                saved.getCitizen().getId(),
                saved.getId(),
                progressNote ? "Repair progress updated" : "Complaint status updated",
                progressNote ? request.remarks() : "Your complaint status is now " + newStatus);

        if ("ADMIN".equals(user.getRole())
                && (("COMPLETION_SUBMITTED".equals(currentStatus)
                    && Set.of("IN_PROGRESS", "RESOLVED").contains(newStatus))
                    || "CLOSED".equals(newStatus))) {
            notifyDepartmentStaff(saved, "Complaint status updated",
                    "Complaint #" + saved.getId() + " is now " + newStatus);
        }

        auditLogService.logAction(
                userId,
                "UPDATE_COMPLAINT_STATUS",
                "COMPLAINT",
                complaintId,
                currentStatus + " -> " + newStatus
                        + " | " + request.remarks());

        return toResponse(saved);
    }

    private void notifyDepartmentStaff(
            Complaint complaint, String title, String message) {

        if (complaint.getDepartment() == null) return;

        for (User staff : userRepository.findByDepartmentId(
                complaint.getDepartment().getId())) {
            if ("DEPARTMENT".equals(staff.getRole())) {
                notificationService.createNotification(
                        staff.getId(), complaint.getId(), title, message);
            }
        }
    }

    private boolean belongsToDepartment(
            User user, Complaint complaint) {

        return "DEPARTMENT".equals(user.getRole())
                && user.getDepartment() != null
                && complaint.getDepartment() != null
                && user.getDepartment().getId().equals(
                        complaint.getDepartment().getId());
    }

    private User findUser(Long id) {

        return userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found"));
    }

    private void requireAdmin(Long userId) {

        if (!"ADMIN".equals(findUser(userId).getRole())) {
            throw new SecurityException("Access denied");
        }
    }

    private Complaint findComplaint(Long id) {

        return complaintRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Complaint not found"));
    }

    private ComplaintResponse toResponse(Complaint complaint) {

        Department department = complaint.getDepartment();

        return new ComplaintResponse(
                complaint.getId(),
                complaint.getTitle(),
                complaint.getDescription(),
                complaint.getCitizen().getId(),
                complaint.getCitizen().getFullName(),
                complaint.getCategory().getId(),
                complaint.getCategory().getName(),
                department == null ? null : department.getId(),
                department == null ? null : department.getName(),
                complaint.getAddress(),
                complaint.getLatitude(),
                complaint.getLongitude(),
                complaint.getStatus(),
                complaint.getPriority(),
                complaint.getCreatedAt(),
                complaint.getUpdatedAt());
    }

    @Transactional(readOnly = true)
    public List<ComplaintHistoryResponse> getComplaintHistory(
            Long complaintId,
            Long userId) {

        getComplaintById(complaintId, userId);

        return complaintHistoryService.getHistory(complaintId);
    }

}