
package com.civicfix.backend.controller;

import com.civicfix.backend.dto.ApiResponse;
import com.civicfix.backend.dto.FeedbackRequest;
import com.civicfix.backend.repository.UserRepository;
import com.civicfix.backend.service.FeedbackService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;

@RestController
@RequestMapping("/api/feedback")
public class FeedbackController {

    private final FeedbackService feedbackService;
    private final UserRepository userRepository;

    public FeedbackController(
            FeedbackService feedbackService,
            UserRepository userRepository) {

        this.feedbackService = feedbackService;
        this.userRepository = userRepository;
    }

    @GetMapping("/complaint/{id}")
    public ApiResponse<Boolean> hasFeedback(@PathVariable("id") Long id, Principal principal) {
        return new ApiResponse<>(true, "Feedback status retrieved",
                feedbackService.hasFeedback(currentUserId(principal), id));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Void>> submitFeedback(
            @Valid @RequestBody FeedbackRequest request,
            Principal principal) {

        feedbackService.submitFeedback(
                currentUserId(principal),
                request
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(
                        true,
                        "Feedback submitted successfully",
                        null
                ));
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
