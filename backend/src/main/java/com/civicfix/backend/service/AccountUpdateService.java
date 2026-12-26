package com.civicfix.backend.service;

import com.civicfix.backend.dto.UserResponse;
import com.civicfix.backend.entity.User;
import com.civicfix.backend.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountUpdateService {
    private final UserRepository users;
    private final UserService userService;
    private final PasswordEncoder encoder;

    public AccountUpdateService(UserRepository users, UserService userService, PasswordEncoder encoder) {
        this.users = users;
        this.userService = userService;
        this.encoder = encoder;
    }

    private User locked(String email) {
        return users.findByEmailForUpdate(email).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required"));
    }

    @Transactional
    public UserResponse updateProfile(String email, String fullName, String phone) {
        User user = locked(email);
        if (!"CITIZEN".equals(user.getRole())) {
            throw new SecurityException("Access denied");
        }
        user.setFullName(fullName.trim());
        user.setPhone(phone == null ? null : phone.trim());
        return userService.toResponse(users.save(user));
    }

    public static void validatePassword(String password) {
        if (password == null || password.isBlank() || password.length() < 8 ||
            password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must contain at least 8 characters and at most 72 UTF-8 bytes");
        }
    }

    @Transactional
    public void changePassword(String email, String current, String next) {
        validatePassword(next);
        User user = locked(email);
        if (current == null || current.getBytes(StandardCharsets.UTF_8).length > 72 ||
            !encoder.matches(current, user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Current password is incorrect");
        }
        if (encoder.matches(next, user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choose a different password");
        }
        user.setPasswordHash(encoder.encode(next));
        users.save(user);
    }

    @Transactional
    public void resetPassword(String email, String expectedHash, String next) {
        validatePassword(next);
        User user = users.findByEmailForUpdate(email).orElseThrow(AccountUpdateService::invalidReset);
        if (!Objects.equals(expectedHash,user.getPasswordHash())) throw invalidReset();
        if (encoder.matches(next,user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choose a different password");
        }
        user.setPasswordHash(encoder.encode(next));
        users.save(user);
    }

    private static ResponseStatusException invalidReset() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,"Reset link is invalid or expired");
    }
}
