package com.civicfix.backend.service;

import com.civicfix.backend.repository.UserRepository;
import com.civicfix.backend.entity.User;
import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PasswordRecoveryService {
    private record Ticket(String email,String passwordHash, Instant expires) {}
    private final UserRepository users;
    private final AccountUpdateService accounts;
    private final ObjectProvider<JavaMailSender> mail;
    private final String baseUrl;
    private final String sender;
    private final String mailMode;
    private final String brevoApiKey;
    private final RestClient brevo;
    private final SecureRandom random = new SecureRandom();
    // Single-instance MVP: reset tokens are kept in memory and expire on server restart.
    private final Map<String, Ticket> tickets = new HashMap<>();
    private final Map<String, Instant> cooldowns = new HashMap<>();
    private final ThreadPoolExecutor queue = new ThreadPoolExecutor(1, 2, 30, TimeUnit.SECONDS,
            new ArrayBlockingQueue<>(64), new ThreadPoolExecutor.AbortPolicy());

    public PasswordRecoveryService(UserRepository users, AccountUpdateService accounts,
            ObjectProvider<JavaMailSender> mail,
            @Value("${civicfix.reset.base-url:}") String baseUrl,
            @Value("${civicfix.mail.from:}") String sender,
            @Value("${civicfix.mail.mode:smtp}") String mailMode,
            @Value("${civicfix.mail.brevo-api-key:}") String brevoApiKey) {
        this.users = users; this.accounts = accounts; this.mail = mail;
        this.baseUrl = baseUrl; this.sender = sender;
        this.mailMode = mailMode; this.brevoApiKey = brevoApiKey;
        var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10)).build());
        factory.setReadTimeout(Duration.ofSeconds(15));
        this.brevo = RestClient.builder().requestFactory(factory)
                .baseUrl("https://api.brevo.com").build();
    }

    private boolean available() {
        if (sender.isBlank() || baseUrl.isBlank()) return false;
        if ("brevo".equals(mailMode)) {
            if (brevoApiKey.isBlank()) return false;
        } else if (!"smtp".equals(mailMode) || mail.getIfAvailable() == null) {
            return false;
        }
        try {
            URI uri=URI.create(baseUrl);
            return uri.getHost()!=null && uri.getUserInfo()==null && uri.getQuery()==null && uri.getFragment()==null &&
                ("https".equals(uri.getScheme()) ||
                ("http".equals(uri.getScheme()) && Set.of("localhost","127.0.0.1").contains(uri.getHost())));
        } catch (IllegalArgumentException ex) { return false; }
    }

    public void request(String email, String address) {
        if (!available()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Password recovery email is not configured");
        email=email.trim().toLowerCase(Locale.ROOT);
        final String destination=email;
        if (!allow(destination,address)) return; // same generic response for throttled/unknown accounts
        try { queue.execute(() -> deliver(destination)); }
        catch (RejectedExecutionException ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Please try again later");
        }
    }

    private synchronized boolean allow(String email,String ip) {
        Instant now=Instant.now();
        cooldowns.values().removeIf(t->!t.isAfter(now));
        tickets.values().removeIf(t->!t.expires().isAfter(now));
        String account="email:"+email, address="ip:"+ip;
        if (cooldowns.containsKey(account)||cooldowns.containsKey(address)||cooldowns.size()>=20000) return false;
        cooldowns.put(account,now.plusSeconds(120));
        cooldowns.put(address,now.plusSeconds(15));
        return true;
    }

    private void deliver(String email) {
        try {
            User user=users.findByEmail(email).orElse(null);
            if (user==null) return;
            byte[] bytes=new byte[32];random.nextBytes(bytes);
            String raw=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
            String key=digest(raw);
            synchronized(this) {
                tickets.values().removeIf(t -> t.email().equals(email) || !t.expires().isAfter(Instant.now()));
                if(tickets.size()>=10000) return;
                tickets.put(key,new Ticket(email,user.getPasswordHash(),Instant.now().plusSeconds(1200)));
            }
            try {
                String root=baseUrl.endsWith("/") ? baseUrl.substring(0,baseUrl.length()-1) : baseUrl;
                String subject = "Reset your CivicFix password";
                String body = "A password reset was requested for your CivicFix account. Open this link within 20 minutes:\n"
                        +root+"/pages/reset-password.html#token="+raw
                        +"\n\nIf you did not request this, ignore this email.";
                if ("brevo".equals(mailMode)) {
                    brevo.post().uri("/v3/smtp/email")
                            .header("api-key", brevoApiKey)
                            .contentType(MediaType.APPLICATION_JSON)
                            .body(Map.of(
                                "sender", Map.of("name", "CivicFix", "email", sender),
                                "to", List.of(Map.of("email", email)),
                                "subject", subject,
                                "textContent", body))
                            .retrieve().toBodilessEntity();
                } else {
                    SimpleMailMessage message = new SimpleMailMessage();
                    message.setFrom(sender);
                    message.setTo(email);
                    message.setSubject(subject);
                    message.setText(body);
                    mail.getObject().send(message);
                }
            } catch (RuntimeException ex) {
                synchronized(this) { tickets.remove(key); }
                // Do not log email addresses, tokens, or provider secrets.
                System.err.println("CivicFix reset email delivery failed.");
            }
        } catch (RuntimeException ex) {
            System.err.println("CivicFix reset request could not be processed.");
        }
    }

    public synchronized void reset(String token, String password) {
        AccountUpdateService.validatePassword(password);
        if(token==null || !token.matches("[A-Za-z0-9_-]{43}")) throw invalid();
        String key=digest(token);
        Ticket ticket=tickets.get(key);
        if(ticket==null || !ticket.expires().isAfter(Instant.now())) {
            tickets.remove(key); throw invalid();
        }
        accounts.resetPassword(ticket.email(),ticket.passwordHash(),password);
        tickets.values().removeIf(t->t.email().equals(ticket.email()));
    }
    private static ResponseStatusException invalid() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,"Reset link is invalid or expired");
    }
    private static String digest(String text) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch(java.security.NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
    @PreDestroy public void shutdown() { queue.shutdownNow(); }
}
