package lk.ceylongo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * CeylonGo API entry point.
 *
 * <p>Tourism booking and payment platform for a Sri Lankan tour guide working with
 * international tourists. Payments are processed through an integration layer that
 * defaults to SIMULATED transactions (see {@code ceylongo.payhere.mode}).</p>
 */
@SpringBootApplication
@EnableScheduling
@ConfigurationPropertiesScan
public class CeylonGoApplication {

    public static void main(String[] args) {
        SpringApplication.run(CeylonGoApplication.class, args);
    }
}
