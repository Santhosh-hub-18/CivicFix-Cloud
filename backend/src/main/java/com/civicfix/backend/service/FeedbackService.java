package com.civicfix.backend.service;

import com.civicfix.backend.dto.FeedbackRequest;
import com.civicfix.backend.entity.Feedback;
import com.civicfix.backend.entity.Complaint;
import com.civicfix.backend.entity.User;

import com.civicfix.backend.repository.FeedbackRepository;
import com.civicfix.backend.repository.ComplaintRepository;
import com.civicfix.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
@Transactional
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;

    public FeedbackService(
            FeedbackRepository feedbackRepository,
            ComplaintRepository complaintRepository,
            UserRepository userRepository) {

        this.feedbackRepository = feedbackRepository;
        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public boolean hasFeedback(Long citizenId, Long complaintId) {
        User citizen = userRepository.findById(citizenId)
                .orElseThrow(() -> new SecurityException("Access denied"));
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new SecurityException("Access denied"));
        if (!"CITIZEN".equals(citizen.getRole()) ||
                !complaint.getCitizen().getId().equals(citizenId)) {
            throw new SecurityException("Access denied");
        }
        return feedbackRepository.existsByComplaintId(complaintId);
    }

    public void submitFeedback(
            Long citizenId,
            FeedbackRequest request) {

        User citizen = userRepository.findById(citizenId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found"));

        if (!"CITIZEN".equals(citizen.getRole())) {
            throw new SecurityException("Access denied");
        }

        Complaint complaint = complaintRepository
                .findById(request.complaintId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Complaint not found"));

        if (!complaint.getCitizen().getId().equals(citizenId)) {

            throw new SecurityException("Access denied");
        }

        if (!Set.of("RESOLVED", "CLOSED")
                .contains(complaint.getStatus())) {

            throw new IllegalArgumentException(
                    "Complaint must be resolved before feedback");
        }

        if (request.rating() == null ||
                request.rating() < 1 ||
                request.rating() > 5) {

            throw new IllegalArgumentException(
                    "Rating must be between 1 and 5");
        }

        if (feedbackRepository.existsByComplaintId(
                request.complaintId())) {

            throw new IllegalArgumentException(
                    "Feedback already submitted");
        }

        Feedback feedback = new Feedback();

        feedback.setCitizen(citizen);
        feedback.setComplaint(complaint);
        feedback.setRating(request.rating());
        feedback.setComments(request.comment());

        feedbackRepository.save(feedback);
    }
}