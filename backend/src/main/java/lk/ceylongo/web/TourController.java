package lk.ceylongo.web;

import jakarta.validation.Valid;
import lk.ceylongo.domain.TourCategory;
import lk.ceylongo.dto.PageResponse;
import lk.ceylongo.dto.TourDetail;
import lk.ceylongo.dto.TourRequest;
import lk.ceylongo.dto.TourSummary;
import lk.ceylongo.service.TourService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

/**
 * Public tour browsing plus administrator tour package management.
 */
@RestController
@RequiredArgsConstructor
public class TourController {

    private final TourService tourService;

    // ------------------------------------------------------------- public

    @GetMapping("/api/tours")
    public PageResponse<TourSummary> search(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) TourCategory category,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Integer maxDuration,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return tourService.search(search, category, minPrice, maxPrice, maxDuration, page, size);
    }

    @GetMapping("/api/tours/featured")
    public List<TourSummary> featured() {
        return tourService.featured();
    }

    @GetMapping("/api/tours/{slug}")
    public TourDetail detail(@PathVariable String slug) {
        return tourService.getBySlug(slug);
    }

    // ----------------------------------------------------- administrator

    @GetMapping("/api/admin/tours")
    @PreAuthorize("hasRole('ADMIN')")
    public PageResponse<TourSummary> adminList(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return tourService.adminList(page, size);
    }

    @GetMapping("/api/admin/tours/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public TourDetail adminDetail(@PathVariable Long id) {
        return tourService.adminGet(id);
    }

    @PostMapping("/api/admin/tours")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TourDetail> create(@Valid @RequestBody TourRequest request) {
        return ResponseEntity.status(201).body(tourService.create(request));
    }

    @PutMapping("/api/admin/tours/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public TourDetail update(@PathVariable Long id, @Valid @RequestBody TourRequest request) {
        return tourService.update(id, request);
    }

    @DeleteMapping("/api/admin/tours/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deactivate(@PathVariable Long id) {
        tourService.deactivate(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/admin/tours/{id}/purge")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> purge(@PathVariable Long id) {
        tourService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
