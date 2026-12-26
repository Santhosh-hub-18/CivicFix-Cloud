package com.civicfix.backend.service;

import com.civicfix.backend.dto.NotificationResponse;
import com.civicfix.backend.entity.Notification;
import com.civicfix.backend.entity.User;
import com.civicfix.backend.entity.Complaint;

import com.civicfix.backend.repository.NotificationRepository;
import com.civicfix.backend.repository.UserRepository;
import com.civicfix.backend.repository.ComplaintRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final ComplaintRepository complaintRepository;

    public NotificationService(
            NotificationRepository notificationRepository,
            UserRepository userRepository,
            ComplaintRepository complaintRepository) {

        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.complaintRepository = complaintRepository;
    }

    public void createNotification(
            Long userId,
            Long complaintId,
            String title,
            String message) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "User not found"));

        Notification notification = new Notification();

        notification.setUser(user);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setRead(false);

        if (complaintId != null) {

            Complaint complaint = complaintRepository
                    .findById(complaintId)
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Complaint not found"));

            notification.setComplaint(complaint);
        }

        notificationRepository.save(notification);
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getUserNotifications(
            Long userId) {

        return notificationRepository
                .findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {

        return notificationRepository
                .countByUserIdAndIsReadFalse(userId);
    }

    public void markAsRead(Long notificationId, Long userId) {

        Notification notification = notificationRepository
                .findById(notificationId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Notification not found"));

        if (!notification.getUser().getId().equals(userId)) {

            throw new SecurityException("Access denied");
        }

        notification.setRead(true);

        notificationRepository.save(notification);
    }

    private NotificationResponse toResponse(
            Notification notification) {

        return new NotificationResponse(
                notification.getId(),
                notification.getComplaint() == null
                        ? null
                        : notification.getComplaint().getId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.isRead(),
                notification.getCreatedAt()
        );
    }
}