
package com.civicfix.backend.controller;

import com.civicfix.backend.dto.ApiResponse;
import com.civicfix.backend.dto.DepartmentRequest;
import com.civicfix.backend.dto.DepartmentResponse;
import com.civicfix.backend.service.DepartmentService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/departments")
public class DepartmentController {

    private final DepartmentService departmentService;

    public DepartmentController(
            DepartmentService departmentService) {

        this.departmentService = departmentService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<DepartmentResponse>> createDepartment(
            @Valid @RequestBody DepartmentRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(
                        true,
                        "Department created successfully",
                        departmentService.createDepartment(request)
                ));
    }

    @GetMapping
    public ApiResponse<List<DepartmentResponse>> getAllDepartments() {

        return new ApiResponse<>(
                true,
                "Departments retrieved successfully",
                departmentService.getAllDepartments()
        );
    }

    @GetMapping("/active")
    public ApiResponse<List<DepartmentResponse>> getActiveDepartments() {

        return new ApiResponse<>(
                true,
                "Active departments retrieved successfully",
                departmentService.getActiveDepartments()
        );
    }

    @GetMapping("/{id}")
    public ApiResponse<DepartmentResponse> getDepartmentById(
            @PathVariable("id") Long id) {

        return new ApiResponse<>(
                true,
                "Department retrieved successfully",
                departmentService.getDepartmentById(id)
        );
    }

    @PutMapping("/{id}")
    public ApiResponse<DepartmentResponse> updateDepartment(
            @PathVariable("id") Long id,
            @Valid @RequestBody DepartmentRequest request) {

        return new ApiResponse<>(
                true,
                "Department updated successfully",
                departmentService.updateDepartment(id, request)
        );
    }

    @PatchMapping("/{id}/deactivate")
    public ApiResponse<Void> deactivateDepartment(
            @PathVariable("id") Long id) {

        departmentService.deactivateDepartment(id);

        return new ApiResponse<>(
                true,
                "Department deactivated successfully",
                null
        );
    }
}
