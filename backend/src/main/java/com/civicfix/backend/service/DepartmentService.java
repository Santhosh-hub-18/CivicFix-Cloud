package com.civicfix.backend.service;

import com.civicfix.backend.entity.Department;
import com.civicfix.backend.repository.DepartmentRepository;
import com.civicfix.backend.dto.DepartmentRequest;
import com.civicfix.backend.dto.DepartmentResponse;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class DepartmentService {

    private final DepartmentRepository departmentRepository;

    public DepartmentService(
            DepartmentRepository departmentRepository) {
        this.departmentRepository = departmentRepository;
    }

    public DepartmentResponse createDepartment(
            DepartmentRequest request) {

        if (request.name() == null || request.name().isBlank()) {
            throw new IllegalArgumentException(
                "Department name is required");
        }

        String name = request.name().trim();

        if (departmentRepository.existsByName(name)) {
            throw new IllegalArgumentException(
                "Department already exists");
        }

        Department department = new Department();

        department.setName(name);
        department.setDescription(request.description());
        department.setEmail(request.email());
        department.setPhone(request.phone());
        department.setActive(true);

        return toResponse(
            departmentRepository.save(department));
    }

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getAllDepartments() {

        return departmentRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DepartmentResponse> getActiveDepartments() {

        return departmentRepository.findByActiveTrue()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DepartmentResponse getDepartmentById(Long id) {

        return toResponse(findDepartment(id));
    }

    public DepartmentResponse updateDepartment(
            Long id, DepartmentRequest request) {

        Department department = findDepartment(id);

        if (request.name() == null || request.name().isBlank()) {
            throw new IllegalArgumentException(
                "Department name is required");
        }

        String name = request.name().trim();

        departmentRepository.findByName(name)
            .filter(existing -> !existing.getId().equals(id))
            .ifPresent(existing -> {
                throw new IllegalArgumentException(
                    "Department name already exists");
            });

        department.setName(name);
        department.setDescription(request.description());
        department.setEmail(request.email());
        department.setPhone(request.phone());

        return toResponse(
            departmentRepository.save(department));
    }

    public DepartmentResponse deactivateDepartment(Long id) {

        Department department = findDepartment(id);
        department.setActive(false);

        return toResponse(
            departmentRepository.save(department));
    }

    private Department findDepartment(Long id) {

        return departmentRepository.findById(id)
                .orElseThrow(() ->
                    new IllegalArgumentException(
                        "Department not found"));
    }

    private DepartmentResponse toResponse(
            Department department) {

        return new DepartmentResponse(
            department.getId(),
            department.getName(),
            department.getDescription(),
            department.getEmail(),
            department.getPhone(),
            department.isActive(),
            department.getCreatedAt()
        );
    }
}