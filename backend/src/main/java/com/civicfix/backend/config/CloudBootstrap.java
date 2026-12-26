package com.civicfix.backend.config;

import com.civicfix.backend.entity.Category;
import com.civicfix.backend.entity.Department;
import com.civicfix.backend.entity.User;
import com.civicfix.backend.repository.CategoryRepository;
import com.civicfix.backend.repository.DepartmentRepository;
import com.civicfix.backend.repository.UserRepository;
import com.civicfix.backend.service.AccountUpdateService;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Initializes a new demonstration database. Never imports local users or complaints. */
@Component
@Profile("render")
public class CloudBootstrap implements ApplicationRunner {
    private final UserRepository users;
    private final DepartmentRepository departments;
    private final CategoryRepository categories;
    private final PasswordEncoder encoder;
    private final String adminEmail;
    private final String adminPassword;

    public CloudBootstrap(UserRepository users, DepartmentRepository departments,
            CategoryRepository categories, PasswordEncoder encoder,
            @Value("${CIVICFIX_BOOTSTRAP_ADMIN_EMAIL:}") String adminEmail,
            @Value("${CIVICFIX_BOOTSTRAP_ADMIN_PASSWORD:}") String adminPassword) {
        this.users = users;
        this.departments = departments;
        this.categories = categories;
        this.encoder = encoder;
        this.adminEmail = adminEmail.trim().toLowerCase(Locale.ROOT);
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        // No public registration can create an administrator.
        // A previously registered citizen is never silently promoted.
        if (users.findByRole("ADMIN").isEmpty()) {
            if (adminEmail.length() > 254
                    || !adminEmail.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
                    || adminPassword.length() < 12) {
                throw new IllegalStateException("Set a valid bootstrap admin email and a private password (12+ characters).");
            }
            AccountUpdateService.validatePassword(adminPassword);
            if (users.existsByEmail(adminEmail)) {
                throw new IllegalStateException("Bootstrap email already belongs to an account. Choose a different private email.");
            }
            User admin = new User();
            admin.setFullName("CivicFix Administrator");
            admin.setEmail(adminEmail);
            admin.setPasswordHash(encoder.encode(adminPassword));
            admin.setRole("ADMIN");
            users.saveAndFlush(admin);
        }
        // Seed categories only for a new installation. Do not re-enable,
        // rename or recreate records changed by the administrator.
        if (categories.count() == 0 && departments.count() == 0) {
            add("Road damage", "Roads Department");
            add("Streetlight issues", "Electrical Department");
            add("Garbage and sanitation", "Sanitation Department");
            add("Drainage", "Drainage Department");
            add("Water leakage", "Water Supply Department");
            add("Footpath damage", "Roads Department");
            add("Traffic issues", "Traffic Department");
            add("Other", "General Services");
        }
    }

    private void add(String name, String departmentName) {
        Department department = departments.findByName(departmentName).orElseGet(() -> {
            Department d = new Department();
            d.setName(departmentName);
            d.setDescription("Demonstration department for " + departmentName);
            return departments.save(d);
        });
        Category category = new Category();
        category.setName(name);
        category.setDescription(name);
        category.setDepartment(department);
        categories.save(category);
    }
}
