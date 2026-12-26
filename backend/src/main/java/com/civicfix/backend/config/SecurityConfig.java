
package com.civicfix.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;

import com.civicfix.backend.service.CustomUserDetailsService;
import com.civicfix.backend.repository.UserRepository;
import org.springframework.security.web.access.intercept.AuthorizationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {

        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            CustomUserDetailsService userDetailsService,
            PasswordEncoder passwordEncoder) {

        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(userDetailsService);

        provider.setPasswordEncoder(passwordEncoder);

        return new ProviderManager(provider);
    }

    @Bean
    public SecurityContextRepository securityContextRepository() {

        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository,
            UserRepository userRepository)
            throws Exception {

        http
            .authenticationManager(authenticationManager)
            .addFilterBefore(new AccountSessionGuard(userRepository), AuthorizationFilter.class)

            .securityContext(context -> context
                .securityContextRepository(
                        securityContextRepository))

            .authorizeHttpRequests(auth -> auth

                                // Public frontend resources

                .requestMatchers(
                    HttpMethod.GET,
                    "/",
                    "/index.html",
                    "/healthz",
                    "/pages/**",
                    "/css/**",
                    "/js/**",
                    "/assets/**",
                    "/favicon.ico"
                ).permitAll()

// Public authentication endpoints

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/auth/register",
                    "/api/auth/login",
                    "/api/auth/forgot-password",
                    "/api/auth/reset-password"
                ).permitAll()

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/auth/csrf"
                ).permitAll()

                // Administrator-only department and category creation

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/departments",
                    "/api/departments/**",
                    "/api/categories",
                    "/api/categories/**"
                ).hasRole("ADMIN")

                // Administrator-only updates

                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/departments/**",
                    "/api/categories/**"
                ).hasRole("ADMIN")

                // Administrator-only status modifications

                .requestMatchers(
                    HttpMethod.PATCH,
                    "/api/departments/**",
                    "/api/categories/**"
                ).hasRole("ADMIN")

                // Administrator-only deletion

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/departments/**",
                    "/api/categories/**"
                ).hasRole("ADMIN")

                // Administrator-only audit logs

                .requestMatchers(
                    "/api/audit-logs",
                    "/api/audit-logs/**"
                ).hasRole("ADMIN")

                // Administrator-only department account creation

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/users/department-account"
                ).hasRole("ADMIN")

                .anyRequest().authenticated()
            )

            .sessionManagement(session -> session
                .sessionCreationPolicy(
                    SessionCreationPolicy.IF_REQUIRED))

            .exceptionHandling(exception -> exception
                .authenticationEntryPoint(
                    new HttpStatusEntryPoint(
                        HttpStatus.UNAUTHORIZED)))

            .formLogin(form -> form.disable())

            .httpBasic(basic -> basic.disable())

            .logout(logout -> logout
                .logoutUrl("/api/auth/logout")
                .invalidateHttpSession(true)
                .clearAuthentication(true)
                .deleteCookies("JSESSIONID")
                .logoutSuccessHandler(
                    (request, response, authentication) ->
                        response.setStatus(
                            HttpStatus.NO_CONTENT.value())));

        return http.build();
    }
}
