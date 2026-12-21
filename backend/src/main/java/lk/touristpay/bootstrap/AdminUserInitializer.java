package lk.touristpay.bootstrap;

import lk.touristpay.config.AppProperties;
import lk.touristpay.domain.Role;
import lk.touristpay.domain.UserAccount;
import lk.touristpay.repository.UserAccountRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the first administrator account on startup.
 *
 * <p>Development profile: falls back to the documented local credentials
 * ({@code admin@touristpay.lk} / {@code Admin123!}). Production profile: the
 * account is only created when {@code ADMIN_EMAIL} and {@code ADMIN_PASSWORD}
 * are provided, otherwise a warning is logged and no account is created.</p>
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class AdminUserInitializer implements ApplicationRunner {

    private final UserAccountRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties appProperties;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String email = appProperties.getAdmin().getEmail();
        String password = appProperties.getAdmin().getPassword();

        if (email == null || email.isBlank()) {
            log.warn("ADMIN_EMAIL is not configured - no administrator account was created");
            return;
        }
        if (password == null || password.isBlank()) {
            log.warn("ADMIN_PASSWORD is not configured - no administrator account was created");
            return;
        }

        String normalized = email.trim().toLowerCase(java.util.Locale.ROOT);
        if (users.existsByEmailIgnoreCase(normalized)) {
            log.info("Administrator account {} already exists", normalized);
            return;
        }
        if (password.length() < 8 || password.chars().noneMatch(Character::isDigit)) {
            throw new IllegalStateException(
                    "ADMIN_PASSWORD must be at least 8 characters and contain a digit");
        }

        UserAccount admin = new UserAccount();
        admin.setEmail(normalized);
        admin.setFullName(appProperties.getAdmin().getFullName());
        admin.setPasswordHash(passwordEncoder.encode(password));
        admin.setRole(Role.ADMIN);
        admin.setEnabled(true);
        users.save(admin);

        log.warn("Created administrator account {} - change the password immediately", normalized);
    }
}
