package lk.touristpay.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lk.touristpay.error.ApiError;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.Instant;

/**
 * Writes JSON 401/403 bodies instead of the default login redirect,
 * which keeps the API usable by the single page application.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class RestSecurityHandlers implements AuthenticationEntryPoint, AccessDeniedHandler {

    private final ObjectMapper objectMapper;

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
                         AuthenticationException authException) throws IOException {
        log.debug("401 for {} {}: {}", request.getMethod(), request.getRequestURI(), authException.getMessage());
        write(response, HttpServletResponse.SC_UNAUTHORIZED, "Unauthorized",
                "Authentication required to access this resource", request);
    }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response,
                       AccessDeniedException accessDeniedException) throws IOException {
        log.debug("403 for {} {}: {}", request.getMethod(), request.getRequestURI(), accessDeniedException.getMessage());
        write(response, HttpServletResponse.SC_FORBIDDEN, "Forbidden",
                "You do not have permission to perform this action", request);
    }

    private void write(HttpServletResponse response, int status, String error,
                       String message, HttpServletRequest request) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        ApiError body = new ApiError(Instant.now(), status, error, message,
                request.getRequestURI(), null);
        objectMapper.writeValue(response.getWriter(), body);
    }
}
