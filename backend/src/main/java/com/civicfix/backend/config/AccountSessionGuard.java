package com.civicfix.backend.config;

import com.civicfix.backend.entity.User;
import com.civicfix.backend.repository.UserRepository;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class AccountSessionGuard extends OncePerRequestFilter {
    public static final String ATTRIBUTE = "civicfix.accountVersion";
    private final UserRepository users;
    public AccountSessionGuard(UserRepository users) { this.users=users; }

    public static String version(User user) {
        try {
            byte[] data=(user.getPasswordHash()+"|"+user.getRole()).getBytes(StandardCharsets.UTF_8);
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data));
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }

    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
            FilterChain chain) throws ServletException, IOException {
        Authentication auth=SecurityContextHolder.getContext().getAuthentication();
        if (request.getServletPath().startsWith("/api/") && auth!=null && auth.isAuthenticated()
                && !(auth instanceof AnonymousAuthenticationToken)) {
            HttpSession session=request.getSession(false);
            Object old=session==null?null:session.getAttribute(ATTRIBUTE);
            User user=users.findByEmail(auth.getName()).orElse(null);
            if (user==null || !version(user).equals(old)) {
                if (session!=null) session.invalidate();
                SecurityContextHolder.clearContext();
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                return;
            }
        }
        chain.doFilter(request,response);
    }
}
