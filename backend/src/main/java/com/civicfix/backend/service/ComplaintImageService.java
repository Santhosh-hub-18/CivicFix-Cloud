
package com.civicfix.backend.service;

import com.civicfix.backend.dto.ComplaintImageResponse;
import com.civicfix.backend.entity.Complaint;
import com.civicfix.backend.entity.ComplaintImage;
import com.civicfix.backend.entity.ComplaintImageContent;
import jakarta.persistence.EntityManager;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.concurrent.Semaphore;
import com.civicfix.backend.entity.User;

import com.civicfix.backend.repository.ComplaintImageRepository;
import com.civicfix.backend.repository.ComplaintRepository;
import com.civicfix.backend.repository.UserRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Iterator;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class ComplaintImageService {

    private final ComplaintImageRepository imageRepository;
    private final ComplaintRepository complaintRepository;
    private final UserRepository userRepository;
    private final Path uploadDirectory;
    private final EntityManager entityManager;
    private final boolean databaseStorage;
    private final Semaphore imageProcessing = new Semaphore(1);

    private static final long MAX_FILE_SIZE =
            5 * 1024 * 1024;

    private static final long MAX_PIXELS = 20_000_000;

    public ComplaintImageService(
            ComplaintImageRepository imageRepository,
            ComplaintRepository complaintRepository,
            UserRepository userRepository,
            EntityManager entityManager,
            @Value("${civicfix.upload.storage:filesystem}") String storage,
            @Value("${civicfix.upload.directory:uploads/complaints}")
            String uploadDirectory) {

        this.imageRepository = imageRepository;
        this.complaintRepository = complaintRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
        if (!"filesystem".equals(storage) && !"database".equals(storage)) {
            throw new IllegalArgumentException("Unknown image storage mode");
        }
        this.databaseStorage = "database".equals(storage);

        this.uploadDirectory = Path.of(uploadDirectory)
                .toAbsolutePath()
                .normalize();
    }

    public ComplaintImageResponse uploadImage(
            Long complaintId,
            Long userId,
            MultipartFile file) {

        Complaint complaint = findComplaint(complaintId);
        User user = findUser(userId);

        String imageType;

        if ("CITIZEN".equals(user.getRole())
                && complaint.getCitizen().getId().equals(userId)
                && "SUBMITTED".equals(complaint.getStatus())) {

            imageType = "ISSUE";

        } else if ("DEPARTMENT".equals(user.getRole())
                && belongsToDepartment(user, complaint)
                && "IN_PROGRESS".equals(complaint.getStatus())) {

            imageType = "REPAIR";

        } else {
            throw new SecurityException(
                    "Image upload is not permitted");
        }

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please select an image");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "Image size must not exceed 5 MB");
        }

        if (databaseStorage && !imageProcessing.tryAcquire()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Another image is being processed. Try again shortly.");
        }
        Path destination = null;

        try (ImageInputStream input =
                     ImageIO.createImageInputStream(
                             file.getInputStream())) {

            if (input == null) {
                throw new IllegalArgumentException(
                        "Invalid image file");
            }

            Iterator<ImageReader> readers =
                    ImageIO.getImageReaders(input);

            if (!readers.hasNext()) {
                throw new IllegalArgumentException(
                        "Invalid image format");
            }

            ImageReader reader = readers.next();

            String format;
            BufferedImage image;

            try {
                reader.setInput(input);

                String detectedFormat =
                        reader.getFormatName();

                if ("JPEG".equalsIgnoreCase(detectedFormat)
                        || "JPG".equalsIgnoreCase(detectedFormat)) {

                    format = "jpg";

                } else if ("PNG".equalsIgnoreCase(detectedFormat)) {

                    format = "png";

                } else {
                    throw new IllegalArgumentException(
                            "Only JPEG and PNG images are allowed");
                }

                long pixels = (long) reader.getWidth(0)
                        * reader.getHeight(0);

                if (pixels > MAX_PIXELS) {
                    throw new IllegalArgumentException(
                            "Image resolution is too large");
                }

                // Keep the existing 20 MP input limit, but downsample large
                // photos in cloud mode to reduce heap usage on the free tier.
                var parameters = reader.getDefaultReadParam();
                if (databaseStorage && pixels > 12_000_000L) {
                    parameters.setSourceSubsampling(2, 2, 0, 0);
                }
                image = reader.read(0, parameters);

            } finally {
                reader.dispose();
            }

            Files.createDirectories(uploadDirectory);

            String filename =
                    UUID.randomUUID() + "." + format;

            destination = uploadDirectory.resolve(filename);

            if (!ImageIO.write(
                    image, format, destination.toFile())) {

                throw new IOException(
                        "Unable to encode image");
            }

            if (Files.size(destination) > MAX_FILE_SIZE) {
                throw new IllegalArgumentException(
                        "Processed image exceeds 5 MB");
            }

            if (!databaseStorage) {
                final Path storedFile = destination;

                TransactionSynchronizationManager
                        .registerSynchronization(
                                new TransactionSynchronization() {

                    @Override
                    public void afterCompletion(int status) {

                        if (status == STATUS_ROLLED_BACK) {
                            deleteQuietly(storedFile);
                        }
                    }
                });

            }
            ComplaintImage complaintImage =
                    new ComplaintImage();

            complaintImage.setComplaint(complaint);
            complaintImage.setImageUrl(filename);
            complaintImage.setImageType(imageType);

            ComplaintImage saved =
                    imageRepository.saveAndFlush(complaintImage);

            if (databaseStorage) {
                entityManager.persist(new ComplaintImageContent(saved.getId(),
                        Files.readAllBytes(destination)));
                entityManager.flush();
            }
            return toResponse(saved);

        } catch (IOException exception) {

            deleteQuietly(destination);

            throw new IllegalStateException(
                    "Unable to process or store image",
                    exception);

        } catch (RuntimeException exception) {

            deleteQuietly(destination);

            throw exception;
        } finally {
            if (databaseStorage) {
                deleteQuietly(destination);
                imageProcessing.release();
            }
        }
    }

    @Transactional(readOnly = true)
    public List<ComplaintImageResponse> getComplaintImages(
            Long complaintId,
            Long userId) {

        Complaint complaint = findComplaint(complaintId);
        User user = findUser(userId);

        checkAccess(user, complaint);

        return imageRepository
                .findByComplaintId(complaintId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public Resource getImageFile(
            Long imageId,
            Long userId) {

        ComplaintImage image = imageRepository
                .findById(imageId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Image not found"));

        User user = findUser(userId);

        checkAccess(user, image.getComplaint());

        String filename = image.getImageUrl();

        if (filename == null
                || !filename.matches(
                "[a-f0-9-]{36}\\.(jpg|png)")) {

            throw new IllegalStateException(
                    "Invalid stored image reference");
        }

        if (databaseStorage) {
            ComplaintImageContent content = entityManager.find(
                    ComplaintImageContent.class, imageId);
            if (content == null) {
                throw new IllegalArgumentException("Image file not found");
            }
            return new ByteArrayResource(content.getData()) {
                @Override
                public String getFilename() {
                    return filename;
                }
            };
        }

        try {
            Path file = uploadDirectory
                    .resolve(filename)
                    .normalize();

            if (!file.startsWith(uploadDirectory)
                    || !Files.isRegularFile(file)
                    || Files.isSymbolicLink(file)) {

                throw new IllegalArgumentException(
                        "Image file not found");
            }

            return new UrlResource(file.toUri());

        } catch (IOException exception) {

            throw new IllegalStateException(
                    "Unable to retrieve image",
                    exception);
        }
    }

    private Complaint findComplaint(Long complaintId) {

        return complaintRepository
                .findById(complaintId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Complaint not found"));
    }

    private User findUser(Long userId) {

        return userRepository
                .findById(userId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "User not found"));
    }

    private boolean belongsToDepartment(
            User user,
            Complaint complaint) {

        return user.getDepartment() != null
                && complaint.getDepartment() != null
                && user.getDepartment().getId().equals(
                        complaint.getDepartment().getId());
    }

    private void checkAccess(
            User user,
            Complaint complaint) {

        boolean allowed =
                "ADMIN".equals(user.getRole())

                || ("CITIZEN".equals(user.getRole())
                && complaint.getCitizen().getId().equals(
                        user.getId()))

                || ("DEPARTMENT".equals(user.getRole())
                && belongsToDepartment(user, complaint));

        if (!allowed) {
            throw new SecurityException("Access denied");
        }
    }

    private ComplaintImageResponse toResponse(
            ComplaintImage image) {

        return new ComplaintImageResponse(
                image.getId(),
                image.getComplaint().getId(),
                "/api/images/" + image.getId(),
                image.getImageType(),
                image.getUploadedAt()
        );
    }

    private void deleteQuietly(Path file) {

        if (file == null) {
            return;
        }

        try {
            Files.deleteIfExists(file);
        } catch (IOException ignored) {
            // Storage cleanup can be retried later.
        }
    }
}
