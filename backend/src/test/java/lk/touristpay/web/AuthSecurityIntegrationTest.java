package lk.touristpay.web;

import com.fasterxml.jackson.databind.ObjectMapper;
import lk.touristpay.TouristPayApplication;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Authentication, session handling and role based access control.
 */
@SpringBootTest(classes = TouristPayApplication.class)
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class AuthSecurityIntegrationTest {

    private static final String EMAIL = "auth.tourist@example.com";
    private static final String PASSWORD = "SecurePass1";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private static String token;
    private static String refreshToken;

    @Test
    @Order(1)
    void registerCreatesTouristAndIssuesTokens() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Grace Hopper","email":"%s","password":"%s",
                                 "country":"Sri Lanka","phone":"+94771234567"}
                                """.formatted(EMAIL, PASSWORD)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("TOURIST"))
                .andExpect(jsonPath("$.expiresIn").value(not(0)))
                .andExpect(cookie().httpOnly("tp_refresh", true))
                .andExpect(r -> {
                    String setCookie = r.getResponse().getHeader("Set-Cookie");
                    assertNotNull(setCookie, "refresh cookie must be set");
                    org.junit.jupiter.api.Assertions.assertTrue(
                            setCookie.contains("SameSite=Strict"),
                            "refresh cookie must be SameSite=Strict: " + setCookie);
                })
                .andReturn();

        var body = objectMapper.readTree(result.getResponse().getContentAsString());
        token = body.get("accessToken").asText();
        assertNotNull(result.getResponse().getCookie("tp_refresh"));
        refreshToken = result.getResponse().getCookie("tp_refresh").getValue();
    }

    @Test
    @Order(2)
    void duplicateRegistrationIsRejected() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Grace Again","email":"%s","password":"%s"}
                                """.formatted(EMAIL, PASSWORD)))
                .andExpect(status().isConflict());
    }

    @Test
    @Order(3)
    void weakPasswordIsRejectedWithFieldError() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Weak","email":"weak@example.com","password":"short"}
                                """))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.fieldErrors.password").exists());
    }

    @Test
    @Order(4)
    void loginWithWrongPasswordIs401() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"wrong-password"}
                                """.formatted(EMAIL)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @Order(5)
    void loginIssuesAccessTokenAndRefreshCookie() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(EMAIL, PASSWORD)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(cookie().httpOnly("tp_refresh", true))
                .andReturn();

        token = objectMapper.readTree(result.getResponse().getContentAsString())
                .get("accessToken").asText();
        refreshToken = result.getResponse().getCookie("tp_refresh").getValue();
    }

    @Test
    @Order(6)
    void refreshTokenRotatesAndOldTokenIsRejected() throws Exception {
        MvcResult refreshed = mockMvc.perform(post("/api/auth/refresh")
                        .cookie(new jakarta.servlet.http.Cookie("tp_refresh", refreshToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();
        String newToken = objectMapper.readTree(refreshed.getResponse().getContentAsString())
                .get("accessToken").asText();
        assertNotNull(newToken);

        // replaying the old (already rotated) token must fail and revoke the family
        mockMvc.perform(post("/api/auth/refresh")
                        .cookie(new jakarta.servlet.http.Cookie("tp_refresh", refreshToken)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @Order(7)
    void meEndpointRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL));
    }

    @Test
    @Order(8)
    void malformedTokenIsRejectedNotCrashed() throws Exception {
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer not-a-jwt"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @Order(9)
    void touristCannotAccessAdminEndpoints() throws Exception {
        mockMvc.perform(get("/api/admin/stats").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/users").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    @Order(10)
    void administratorCanSignInAndReadDashboard() throws Exception {
        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"admin@touristpay.lk","password":"Admin123!"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andReturn();

        String adminToken = objectMapper.readTree(login.getResponse().getContentAsString())
                .get("accessToken").asText();

        mockMvc.perform(get("/api/admin/stats").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalTours").value(not(0)));

        mockMvc.perform(get("/api/admin/currencies").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.code == 'LKR')]").isNotEmpty());

        mockMvc.perform(get("/api/admin/tours").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());
    }

    @Test
    @Order(11)
    void anonymousUserCannotCreateBookings() throws Exception {
        mockMvc.perform(post("/api/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"tourId\":1,\"startDate\":\"2027-05-05\",\"guests\":1,"
                                + "\"paymentPlan\":\"DEPOSIT\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @Order(12)
    void logoutClearsTheRefreshCookie() throws Exception {
        mockMvc.perform(post("/api/auth/logout")
                        .cookie(new jakarta.servlet.http.Cookie("tp_refresh", refreshToken)))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge("tp_refresh", 0));
    }
}
