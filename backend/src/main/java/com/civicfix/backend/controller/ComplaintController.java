
package com.civicfix.backend.controller;

import com.civicfix.backend.dto.*;
import com.civicfix.backend.repository.UserRepository;
import com.civicfix.backend.service.ComplaintService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;
    private final UserRepository userRepository;

    public ComplaintController(
            ComplaintService complaintService,
            UserRepository userRepository) {

        this.complaintService = complaintService;
        this.userRepository = userRepository;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ComplaintResponse>>
            createComplaint(
                    @Valid @RequestBody ComplaintRequest request,
                    Principal principal) {

        ComplaintResponse response =
                complaintService.createComplaint(
                        currentUserId(principal),
                        request
                );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(
                        true,
                        "Complaint submitted successfully",
                        response
                ));
    }

    @GetMapping
    public ApiResponse<List<ComplaintResponse>> getAllComplaints(
            Principal principal) {

        return new ApiResponse<>(
                true,
                "Complaints retrieved successfully",
                complaintService.getAllComplaints(
                        currentUserId(principal))
        );
    }

    @GetMapping("/my")
    public ApiResponse<List<ComplaintResponse>> getMyComplaints(
            Principal principal) {

        return new ApiResponse<>(
                true,
                "Your complaints retrieved successfully",
                complaintService.getCitizenComplaints(
                        currentUserId(principal))
        );
    }

    @GetMapping("/department")
    public ApiResponse<List<ComplaintResponse>>
            getDepartmentComplaints(Principal principal) {

        return new ApiResponse<>(
                true,
                "Department complaints retrieved successfully",
                complaintService.getDepartmentComplaints(
                        currentUserId(principal))
        );
    }

    @GetMapping("/{id}")
    public ApiResponse<ComplaintResponse> getComplaintById(
            @PathVariable("id") Long id,
            Principal principal) {

        return new ApiResponse<>(
                true,
                "Complaint retrieved successfully",
                complaintService.getComplaintById(
                        id,
                        currentUserId(principal))
        );
    }

    @PatchMapping("/{id}/assign")
    public ApiResponse<ComplaintResponse> assignComplaint(
            @PathVariable("id") Long id,
            @Valid @RequestBody ComplaintAssignmentRequest request,
            Principal principal) {

        return new ApiResponse<>(
                true,
                "Complaint assigned successfully",
                complaintService.assignComplaint(
                        id,
                        currentUserId(principal),
                        request)
        );
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<ComplaintResponse> updateStatus(
            @PathVariable("id") Long id,
            @Valid @RequestBody ComplaintStatusRequest request,
            Principal principal) {

        return new ApiResponse<>(
                true,
                "Complaint status updated successfully",
                complaintService.updateStatus(
                        id,
                        currentUserId(principal),
                        request)
        );
    }

    @GetMapping("/{id}/history")
    public ApiResponse<List<ComplaintHistoryResponse>>
            getComplaintHistory(
                    @PathVariable("id") Long id,
                    Principal principal) {

        return new ApiResponse<>(
                true,
                "Complaint history retrieved successfully",
                complaintService.getComplaintHistory(
                        id,
                        currentUserId(principal))
        );
    }

    private Long currentUserId(Principal principal) {

        if (principal == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required"
            );
        }

        return userRepository.findByEmail(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found"
                ))
                .getId();
    }
}
