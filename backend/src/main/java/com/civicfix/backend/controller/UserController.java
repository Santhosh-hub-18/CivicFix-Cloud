
package com.civicfix.backend.controller;

import com.civicfix.backend.dto.*;
import com.civicfix.backend.entity.User;
import com.civicfix.backend.repository.UserRepository;
import com.civicfix.backend.service.UserService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final UserRepository userRepository;

    public UserController(
            UserService userService,
            UserRepository userRepository) {

        this.userService = userService;
        this.userRepository = userRepository;
    }

    @GetMapping("/me")
    public ApiResponse<UserResponse> getCurrentUser(
            Principal principal) {

        User user = currentUser(principal);

        return new ApiResponse<>(
                true,
                "Profile retrieved successfully",
                userService.getUserById(user.getId())
        );
    }

    @GetMapping
    public ApiResponse<List<UserResponse>> getAllUsers(
            Principal principal) {

        requireAdmin(principal);

        return new ApiResponse<>(
                true,
                "Users retrieved successfully",
                userService.getAllUsers()
        );
    }

    @GetMapping("/{id}")
    public ApiResponse<UserResponse> getUserById(
            @PathVariable("id") Long id,
            Principal principal) {

        User user = currentUser(principal);

        if (!"ADMIN".equals(user.getRole())
                && !user.getId().equals(id)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Access denied"
            );
        }

        return new ApiResponse<>(
                true,
                "User retrieved successfully",
                userService.getUserById(id)
        );
    }

    @GetMapping("/role/{role}")
    public ApiResponse<List<UserResponse>> getUsersByRole(
            @PathVariable("role") String role,
            Principal principal) {

        requireAdmin(principal);

        return new ApiResponse<>(
                true,
                "Users retrieved successfully",
                userService.getUsersByRole(role)
        );
    }

    @GetMapping("/department/{departmentId}")
    public ApiResponse<List<UserResponse>> getUsersByDepartment(
            @PathVariable("departmentId") Long departmentId,
            Principal principal) {

        requireAdmin(principal);

        return new ApiResponse<>(
                true,
                "Department users retrieved successfully",
                userService.getUsersByDepartment(departmentId)
        );
    }

    @PostMapping("/department-account")
    public ResponseEntity<ApiResponse<UserResponse>>
            createDepartmentAccount(
                    @Valid @RequestBody DepartmentAccountRequest request,
                    Principal principal) {

        User admin = requireAdmin(principal);

        UserResponse response =
                userService.createDepartmentAccount(
                        admin.getId(),
                        request
                );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(
                        true,
                        "Department account created successfully",
                        response
                ));
    }

    private User currentUser(Principal principal) {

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
                ));
    }

    private User requireAdmin(Principal principal) {

        User user = currentUser(principal);

        if (!"ADMIN".equals(user.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator access required"
            );
        }

        return user;
    }
}
