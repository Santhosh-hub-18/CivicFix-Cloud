
package com.civicfix.backend.service;

import com.civicfix.backend.dto.RegisterRequest;
import com.civicfix.backend.dto.LoginRequest;
import com.civicfix.backend.dto.LoginResponse;
import com.civicfix.backend.dto.UserResponse;
import com.civicfix.backend.entity.User;
import com.civicfix.backend.repository.UserRepository;
import com.civicfix.backend.exception.BadRequestException;
import com.civicfix.backend.exception.DuplicateResourceException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.util.Locale;
import java.nio.charset.StandardCharsets;

@Service
@Transactional
public class AuthService {

    private final UserRepository userRepository;
    private final UserService userService;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    public AuthService(
            UserRepository userRepository,
            UserService userService) {

        this.userRepository = userRepository;
        this.userService = userService;
    }

    public UserResponse register(RegisterRequest request) {

        if (request.fullName() == null ||
                request.fullName().isBlank()) {

            throw new BadRequestException(
                    "Full name is required");
        }

        if (request.email() == null ||
                request.email().isBlank()) {

            throw new BadRequestException(
                    "Email is required");
        }

        if (request.password() == null ||
                request.password().length() < 8 ||
                request.password().getBytes(
                    StandardCharsets.UTF_8).length > 72) {

            throw new BadRequestException(
                    "Password must contain at least 8 characters "
                    + "and must not exceed 72 UTF-8 bytes");
        }

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(email)) {

            throw new DuplicateResourceException(
                    "Email already registered");
        }

        User user = new User();

        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPhone(request.phone());

        user.setPasswordHash(
                passwordEncoder.encode(request.password()));

        user.setRole("CITIZEN");

        return userService.toResponse(
                userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {

        if (request.email() == null ||
                request.password() == null ||
                request.password().getBytes(
                    StandardCharsets.UTF_8).length > 72) {

            throw new IllegalArgumentException(
                    "Invalid email or password");
        }

        String email = request.email()
                .trim()
                .toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Invalid email or password"));

        if (!passwordEncoder.matches(
                request.password(),
                user.getPasswordHash())) {

            throw new IllegalArgumentException(
                    "Invalid email or password");
        }

        return new LoginResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                "Credentials verified successfully"
        );
    }
}
