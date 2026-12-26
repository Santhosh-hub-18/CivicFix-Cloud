package com.civicfix.backend.service;

import com.civicfix.backend.dto.UserResponse;
import com.civicfix.backend.dto.DepartmentAccountRequest;

import com.civicfix.backend.entity.User;
import com.civicfix.backend.entity.Department;

import com.civicfix.backend.repository.UserRepository;
import com.civicfix.backend.repository.DepartmentRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.List;
import java.util.Locale;
import java.nio.charset.StandardCharsets;

@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final AuditLogService auditLogService;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    public UserService(
            UserRepository userRepository,
            DepartmentRepository departmentRepository,
            AuditLogService auditLogService) {

        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.auditLogService = auditLogService;
    }

    public UserResponse getUserById(Long id) {

        return toResponse(findUser(id));
    }

    public List<UserResponse> getAllUsers() {

        return userRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<UserResponse> getUsersByRole(String role) {

        return userRepository.findByRole(role)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<UserResponse> getUsersByDepartment(
            Long departmentId) {

        return userRepository.findByDepartmentId(departmentId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public UserResponse createDepartmentAccount(
            Long adminId,
            DepartmentAccountRequest request) {

        User admin = findUser(adminId);

        if (!"ADMIN".equals(admin.getRole())) {
            throw new SecurityException(
                    "Only administrators can create department accounts");
        }

        if (request == null) {
            throw new IllegalArgumentException(
                    "Account details are required");
        }

        if (request.fullName() == null
                || request.fullName().isBlank()) {

            throw new IllegalArgumentException(
                    "Full name is required");
        }

        if (request.email() == null
                || request.email().isBlank()) {

            throw new IllegalArgumentException(
                    "Email is required");
        }

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalArgumentException(
                    "Invalid email address");
        }

        if (userRepository.existsByEmail(email)) {

            throw new IllegalArgumentException(
                    "Email already registered");
        }

        if (request.password() == null
                || request.password().length() < 8) {

            throw new IllegalArgumentException(
                    "Password must contain at least 8 characters");
        }

        if (request.password()
                .getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new IllegalArgumentException(
                    "Password must not exceed 72 bytes");
        }

        if (request.departmentId() == null) {

            throw new IllegalArgumentException(
                    "Department ID is required");
        }

        Department department = departmentRepository
                .findById(request.departmentId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Department not found"));

        if (!department.isActive()) {

            throw new IllegalArgumentException(
                    "Department is inactive");
        }

        User user = new User();

        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(request.phone());

        user.setPasswordHash(
                passwordEncoder.encode(request.password()));

        user.setRole("DEPARTMENT");
        user.setDepartment(department);

        User saved = userRepository.save(user);

        auditLogService.logAction(
                adminId,
                "CREATE_DEPARTMENT_ACCOUNT",
                "USER",
                saved.getId(),
                "Department account created for "
                        + department.getName());

        return toResponse(saved);
    }

    public User findUser(Long id) {

        return userRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found"));
    }

    public UserResponse toResponse(User user) {

        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getDepartment() == null
                        ? null
                        : user.getDepartment().getId(),
                user.getCreatedAt()
        );
    }
}