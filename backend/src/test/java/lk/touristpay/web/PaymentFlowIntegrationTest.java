package lk.touristpay.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lk.touristpay.TouristPayApplication;
import lk.touristpay.service.payhere.PayHereHashes;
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

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End to end tour booking and payment flow against the embedded database.
 *
 * <p>Covers the security properties that matter most: payments only become
 * PAID through a verified server side notification, duplicates never credit a
 * booking twice, and the browser cannot claim success on its own.</p>
 */
@SpringBootTest(classes = TouristPayApplication.class)
@AutoConfigureMockMvc
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class PaymentFlowIntegrationTest {

    private static final String MERCHANT_ID = "SIMULATED-MERCHANT-ID";
    private static final String SECRET = "simulated-merchant-secret-dev-only";
    private static final String EMAIL = "flow.tourist@example.com";
    private static final String PASSWORD = "Holiday123";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private static String touristToken;
    private static String bookingReference;
    private static String paymentReference;
    private static java.math.BigDecimal depositAmount;

    @Test
    @Order(1)
    void touristCanRegisterAndReceiveTokens() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Ada Traveller","email":"%s","password":"%s",
                                 "country":"United Kingdom","phone":"+441234567890"}
                                """.formatted(EMAIL, PASSWORD)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("TOURIST"))
                .andReturn();

        touristToken = objectMapper.readTree(result.getResponse().getContentAsString())
                .get("accessToken").asText();
        assertNotNull(result.getResponse().getCookie("tp_refresh"),
                "refresh token must be delivered as an HttpOnly cookie");
    }

    @Test
    @Order(2)
    void canListToursAndReadOne() throws Exception {
        mockMvc.perform(get("/api/tours").param("page", "0").param("size", "20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.totalElements").value(org.hamcrest.Matchers.greaterThan(0)));

        MvcResult result = mockMvc.perform(get("/api/tours/featured"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode featured = objectMapper.readTree(result.getResponse().getContentAsString());
        assertTrue(featured.isArray() && featured.size() > 0, "seeded featured tours expected");
    }

    @Test
    @Order(3)
    void bookingRequiresValidation() throws Exception {
        mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + touristToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"guests\":2,\"paymentPlan\":\"DEPOSIT\"}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.fieldErrors.tourId").exists())
                .andExpect(jsonPath("$.fieldErrors.startDate").exists());
    }

    @Test
    @Order(4)
    void touristCanCreateDepositBooking() throws Exception {
        MvcResult tours = mockMvc.perform(get("/api/tours").param("size", "1"))
                .andExpect(status().isOk()).andReturn();
        long tourId = objectMapper.readTree(tours.getResponse().getContentAsString())
                .get("content").get(0).get("id").asLong();

        MvcResult result = mockMvc.perform(post("/api/bookings")
                        .header("Authorization", "Bearer " + touristToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"tourId":%d,"startDate":"%s","guests":2,
                                 "contactPhone":"+441234567890","paymentPlan":"DEPOSIT"}
                                """.formatted(tourId, LocalDate.now().plusDays(45))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.reference").value(org.hamcrest.Matchers.startsWith("BK-")))
                .andReturn();

        JsonNode booking = objectMapper.readTree(result.getResponse().getContentAsString());
        bookingReference = booking.get("reference").asText();
        depositAmount = booking.get("depositAmount").decimalValue();
        assertTrue(depositAmount.signum() > 0);
        assertEquals(0, booking.get("amountPaid").decimalValue().signum());
    }

    @Test
    @Order(5)
    void creatingAPaymentReturnsALinkWithoutCardFields() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/payments/intent")
                        .header("Authorization", "Bearer " + touristToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"bookingReference":"%s","type":"DEPOSIT"}
                                """.formatted(bookingReference)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentReference").value(org.hamcrest.Matchers.startsWith("TP-")))
                .andExpect(jsonPath("$.simulated").value(true))
                .andReturn();

        JsonNode intent = objectMapper.readTree(result.getResponse().getContentAsString());
        paymentReference = intent.get("paymentReference").asText();
        String link = intent.get("paymentLink").asText();
        assertTrue(link.contains("/pay/" + paymentReference), "link must point at the checkout page");
        assertFalse(link.toLowerCase().contains("card"), "no card data in the link");
    }

    @Test
    @Order(6)
    void duplicateIntentDoesNotCreateASecondPayment() throws Exception {
        MvcResult first = mockMvc.perform(post("/api/payments/intent")
                        .header("Authorization", "Bearer " + touristToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"bookingReference":"%s","type":"DEPOSIT"}
                                """.formatted(bookingReference)))
                .andExpect(status().isOk()).andReturn();

        MvcResult second = mockMvc.perform(post("/api/payments/intent")
                        .header("Authorization", "Bearer " + touristToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"bookingReference":"%s","type":"DEPOSIT"}
                                """.formatted(bookingReference)))
                .andExpect(status().isOk()).andReturn();

        String firstRef = objectMapper.readTree(first.getResponse().getContentAsString())
                .get("paymentReference").asText();
        String secondRef = objectMapper.readTree(second.getResponse().getContentAsString())
                .get("paymentReference").asText();
        assertEquals(firstRef, secondRef, "a pending intent must be reused, not duplicated");
    }

    @Test
    @Order(7)
    void simulatedSuccessConfirmsTheBooking() throws Exception {
        mockMvc.perform(post("/api/payments/simulate")
                        .header("Authorization", "Bearer " + touristToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"paymentReference":"%s","outcome":"SUCCESS"}
                                """.formatted(paymentReference)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accepted").value(true));

        mockMvc.perform(get("/api/payments/" + paymentReference + "/status")
                        .header("Authorization", "Bearer " + touristToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.bookingStatus").value("CONFIRMED"));

        MvcResult booking = mockMvc.perform(get("/api/bookings/" + bookingReference)
                        .header("Authorization", "Bearer " + touristToken))
                .andExpect(status().isOk()).andReturn();
        JsonNode node = objectMapper.readTree(booking.getResponse().getContentAsString());
        assertEquals("CONFIRMED", node.get("status").asText());
        assertEquals(0, depositAmount.compareTo(node.get("amountPaid").decimalValue()));
    }

    @Test
    @Order(8)
    void replayingTheSimulatedPaymentCannotCreditTwice() throws Exception {
        mockMvc.perform(post("/api/payments/simulate")
                        .header("Authorization", "Bearer " + touristToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"paymentReference":"%s","outcome":"SUCCESS"}
                                """.formatted(paymentReference)))
                .andExpect(status().isConflict());

        MvcResult booking = mockMvc.perform(get("/api/bookings/" + bookingReference)
                        .header("Authorization", "Bearer " + touristToken))
                .andExpect(status().isOk()).andReturn();
        JsonNode node = objectMapper.readTree(booking.getResponse().getContentAsString());
        assertEquals(0, depositAmount.compareTo(node.get("amountPaid").decimalValue()),
                "amount paid must not grow after a replay");
    }

    @Test
    @Order(9)
    void gatewayRetryWithSameSignatureIsIgnored() throws Exception {
        String amount = String.format(java.util.Locale.ROOT, "%.2f", depositAmount);
        String signature = PayHereHashes.notifySignature(MERCHANT_ID, paymentReference, amount,
                "LKR", "2", SECRET);

        // exact same notification the simulator already applied
        MvcResult retry = mockMvc.perform(post("/api/payments/notify")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("merchant_id", MERCHANT_ID)
                        .param("order_id", paymentReference)
                        .param("payhere_amount", amount)
                        .param("payhere_currency", "LKR")
                        .param("status_code", "2")
                        .param("status_message", "PayHere retry")
                        .param("md5sig", signature))
                .andExpect(status().isOk()).andReturn();

        JsonNode body = objectMapper.readTree(retry.getResponse().getContentAsString());
        assertTrue(body.get("message").asText().toLowerCase().contains("already"),
                "retry must be reported as already processed: " + body);

        MvcResult booking = mockMvc.perform(get("/api/bookings/" + bookingReference)
                        .header("Authorization", "Bearer " + touristToken))
                .andExpect(status().isOk()).andReturn();
        JsonNode node = objectMapper.readTree(booking.getResponse().getContentAsString());
        assertEquals(0, depositAmount.compareTo(node.get("amountPaid").decimalValue()),
                "a gateway retry must never credit the booking twice");
    }

    @Test
    @Order(10)
    void forgedNotificationIsRejected() throws Exception {
        mockMvc.perform(post("/api/payments/notify")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("merchant_id", MERCHANT_ID)
                        .param("order_id", paymentReference)
                        .param("payhere_amount", "999999.00")
                        .param("payhere_currency", "LKR")
                        .param("status_code", "2")
                        .param("md5sig", "deadbeefdeadbeefdeadbeefdeadbeef"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accepted").value(false));

        mockMvc.perform(get("/api/payments/" + paymentReference + "/status")
                        .header("Authorization", "Bearer " + touristToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));
    }

    @Test
    @Order(11)
    void qrCodeEndpointReturnsPng() throws Exception {
        mockMvc.perform(get("/api/payments/" + paymentReference + "/qr")
                        .header("Authorization", "Bearer " + touristToken))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .header().string("Content-Type", "image/png"));
    }

    @Test
    @Order(12)
    void anotherTouristCannotReadThisPayment() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Mallory","email":"mallory@example.com",
                                 "password":"Password1"}
                                """))
                .andExpect(status().isCreated());

        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"mallory@example.com\",\"password\":\"Password1\"}"))
                .andExpect(status().isOk()).andReturn();
        String mallory = objectMapper.readTree(login.getResponse().getContentAsString())
                .get("accessToken").asText();

        mockMvc.perform(get("/api/payments/" + paymentReference + "/status")
                        .header("Authorization", "Bearer " + mallory))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/payments/simulate")
                        .header("Authorization", "Bearer " + mallory)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"paymentReference":"%s","outcome":"SUCCESS"}
                                """.formatted(paymentReference)))
                .andExpect(status().isForbidden());
    }
}
