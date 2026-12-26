package com.civicfix.backend.controller;

import com.civicfix.backend.dto.ApiResponse;
import com.civicfix.backend.dto.ComplaintImageResponse;
import com.civicfix.backend.repository.UserRepository;
import com.civicfix.backend.service.ComplaintImageService;

import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/images")
public class ComplaintImageController {

    private final ComplaintImageService imageService;
    private final UserRepository userRepository;

    public ComplaintImageController(
            ComplaintImageService imageService,
            UserRepository userRepository) {

        this.imageService = imageService;
        this.userRepository = userRepository;
    }

    @PostMapping(
            value = "/complaint/{complaintId}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<ApiResponse<ComplaintImageResponse>>
            uploadImage(
                    @PathVariable("complaintId") Long complaintId,
                    @RequestParam("file") MultipartFile file,
                    Principal principal) {

        ComplaintImageResponse response =
                imageService.uploadImage(
                        complaintId,
                        currentUserId(principal),
                        file
                );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(
                        true,
                        "Image uploaded successfully",
                        response
                ));
    }

    @GetMapping("/complaint/{complaintId}")
    public ApiResponse<List<ComplaintImageResponse>>
            getComplaintImages(
                    @PathVariable("complaintId") Long complaintId,
                    Principal principal) {

        return new ApiResponse<>(
                true,
                "Images retrieved successfully",
                imageService.getComplaintImages(
                        complaintId,
                        currentUserId(principal))
        );
    }

    @GetMapping("/{imageId}")
    public ResponseEntity<Resource> getImage(
            @PathVariable("imageId") Long imageId,
            Principal principal) {

        Resource resource = imageService.getImageFile(
                imageId,
                currentUserId(principal)
        );

        String filename = resource.getFilename();

        String name = filename == null
                ? ""
                : filename.toLowerCase(Locale.ROOT);

        MediaType contentType;

        if (name.endsWith(".png")) {
            contentType = MediaType.IMAGE_PNG;
        } else if (name.endsWith(".jpg")
                || name.endsWith(".jpeg")) {
            contentType = MediaType.IMAGE_JPEG;
        } else if (name.endsWith(".webp")) {
            contentType = MediaType.parseMediaType("image/webp");
        } else {
            contentType = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(contentType)
                .cacheControl(CacheControl.noStore())
                .header("X-Content-Type-Options", "nosniff")
                .body(resource);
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