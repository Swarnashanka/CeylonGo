package lk.touristpay.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lk.touristpay.domain.TourCategory;

import java.math.BigDecimal;

/**
 * Create / update payload for an administrator managing tour packages.
 * Line based fields (highlights, itinerary, includes, excludes) use '|'
 * as the item separator.
 */
public record TourRequest(
        @NotBlank(message = "Title is required")
        @Size(max = 160)
        String title,

        @NotBlank(message = "Slug is required")
        @Pattern(regexp = "^[a-z0-9]+(?:-[a-z0-9]+)*$",
                message = "Slug may contain lowercase letters, digits and hyphens only")
        @Size(max = 140)
        String slug,

        @NotBlank(message = "Summary is required")
        @Size(max = 500)
        String summary,

        @NotBlank(message = "Description is required")
        @Size(max = 4000)
        String description,

        @NotBlank(message = "Destination is required")
        @Size(max = 120)
        String destination,

        @NotNull(message = "Category is required")
        TourCategory category,

        @Min(value = 1, message = "Duration must be at least 1 day")
        int durationDays,

        @Min(value = 0, message = "Nights cannot be negative")
        int durationNights,

        @Min(value = 1, message = "At least one guest must be supported")
        int maxGuests,

        @NotNull(message = "Price is required")
        @DecimalMin(value = "1000", message = "Price must be at least LKR 1,000")
        @DecimalMax(value = "10000000", message = "Price must be below LKR 10,000,000")
        BigDecimal priceLkr,

        @DecimalMin(value = "0", message = "Discount cannot be negative")
        @DecimalMax(value = "90", message = "Discount cannot exceed 90%")
        BigDecimal discountPercent,

        @DecimalMin(value = "0", message = "Deposit percent cannot be negative")
        @DecimalMax(value = "100", message = "Deposit percent cannot exceed 100%")
        BigDecimal depositPercent,

        @Size(max = 4000) String highlights,
        @Size(max = 8000) String itinerary,
        @Size(max = 4000) String includesList,
        @Size(max = 4000) String excludesList,

        @Pattern(regexp = "^$|^/images/.*|^https?://.*",
                message = "Image must be a site path or an http(s) URL")
        @Size(max = 500)
        String imageUrl,

        boolean featured,

        boolean active) {
}
