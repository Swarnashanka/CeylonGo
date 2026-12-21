package lk.touristpay;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * TouristPay API entry point.
 *
 * <p>Tourism booking and payment platform for a Sri Lankan tour guide working with
 * international tourists. Payments are processed through an integration layer that
 * defaults to SIMULATED transactions (see {@code touristpay.payhere.mode}).</p>
 */
@SpringBootApplication
@EnableScheduling
@ConfigurationPropertiesScan
public class TouristPayApplication {

    public static void main(String[] args) {
        SpringApplication.run(TouristPayApplication.class, args);
    }
}
