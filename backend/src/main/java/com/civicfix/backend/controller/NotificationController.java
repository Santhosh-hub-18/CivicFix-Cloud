package com.civicfix.backend.controller;

import com.civicfix.backend.dto.*;
import com.civicfix.backend.repository.UserRepository;
import com.civicfix.backend.service.NotificationService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final UserRepository userRepository;

    public NotificationController(
            NotificationService notificationService,
            UserRepository userRepository) {

        this.notificationService = notificationService;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ApiResponse<List<NotificationResponse>> getNotifications(
            Principal principal) {

        return new ApiResponse<>(
                true,
                "Notifications retrieved successfully",
                notificationService.getUserNotifications(
                        currentUserId(principal))
        );
    }

    @GetMapping("/unread-count")
    public ApiResponse<Long> getUnreadCount(
            Principal principal) {

        return new ApiResponse<>(
                true,
                "Unread count retrieved successfully",
                notificationService.getUnreadCount(
                        currentUserId(principal))
        );
    }

    @PatchMapping("/{id}/read")
    public ApiResponse<Void> markAsRead(
            @PathVariable("id") Long id,
            Principal principal) {

        notificationService.markAsRead(
                id,
                currentUserId(principal)
        );

        return new ApiResponse<>(
                true,
                "Notification marked as read",
                null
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