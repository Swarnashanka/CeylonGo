package lk.ceylongo.service;

import lk.ceylongo.domain.TourCategory;
import lk.ceylongo.domain.TourPackage;
import lk.ceylongo.dto.PageResponse;
import lk.ceylongo.dto.TourDetail;
import lk.ceylongo.dto.TourRequest;
import lk.ceylongo.dto.TourSummary;
import lk.ceylongo.error.ApiException;
import lk.ceylongo.repository.TourPackageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Public tour browsing plus administrator CRUD operations.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class TourService {

    private static final int MAX_PAGE_SIZE = 60;

    private final TourPackageRepository tours;

    @Transactional(readOnly = true)
    public PageResponse<TourSummary> search(String search, TourCategory category,
                                            BigDecimal minPrice, BigDecimal maxPrice,
                                            Integer maxDuration, int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampSize(size),
                Sort.by(Sort.Direction.DESC, "featured").and(Sort.by("rating")));
        String term = (search == null || search.isBlank()) ? null : search.trim();

        Page<TourPackage> result = tours.search(term, category, minPrice, maxPrice,
                maxDuration, pageable);
        return new PageResponse<>(result.getContent().stream().map(Mappers::toSummary).toList(),
                result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public List<TourSummary> featured() {
        return tours.findTop6ByActiveTrueAndFeaturedTrueOrderByRatingDesc().stream()
                .map(Mappers::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public TourDetail getBySlug(String slug) {
        TourPackage tour = tours.findBySlug(slug)
                .orElseThrow(() -> ApiException.notFound("Tour not found"));
        if (!tour.isActive()) {
            throw ApiException.notFound("Tour not found");
        }
        return Mappers.toDetail(tour);
    }

    // ------------------------------------------------------- administrator

    @Transactional(readOnly = true)
    public PageResponse<TourSummary> adminList(int page, int size) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampSize(size),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<TourPackage> result = tours.findAll(pageable);
        return new PageResponse<>(result.getContent().stream().map(Mappers::toSummary).toList(),
                result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages());
    }

    /**
     * Full detail for the administrator editor. Unlike the public detail
     * endpoint this also returns deactivated tours, so they can be re-published.
     */
    @Transactional(readOnly = true)
    public TourDetail adminGet(Long id) {
        return Mappers.toDetail(require(id));
    }

    @Transactional
    public TourDetail create(TourRequest request) {
        if (tours.existsBySlug(request.slug())) {
            throw ApiException.conflict("A tour with this slug already exists");
        }
        TourPackage tour = new TourPackage();
        apply(tour, request);
        tours.save(tour);
        log.info("Administrator created tour {} ({})", tour.getTitle(), tour.getSlug());
        return Mappers.toDetail(tour);
    }

    @Transactional
    public TourDetail update(Long id, TourRequest request) {
        TourPackage tour = require(id);
        if (!tour.getSlug().equals(request.slug()) && tours.existsBySlug(request.slug())) {
            throw ApiException.conflict("A tour with this slug already exists");
        }
        apply(tour, request);
        tours.save(tour);
        log.info("Administrator updated tour id {}", id);
        return Mappers.toDetail(tour);
    }

    /**
     * Deactivates a tour instead of hard-deleting it so historical bookings stay
     * valid. The tour disappears from all public listings immediately.
     */
    @Transactional
    public void deactivate(Long id) {
        TourPackage tour = require(id);
        tour.setActive(false);
        tours.save(tour);
        log.info("Administrator deactivated tour id {} ({})", id, tour.getSlug());
    }

    @Transactional
    public void delete(Long id) {
        TourPackage tour = require(id);
        if (tour.isActive()) {
            throw ApiException.conflict(
                    "Active tours must be deactivated first so existing bookings stay valid");
        }
        tours.delete(tour);
        log.info("Administrator permanently deleted tour id {}", id);
    }

    private TourPackage require(Long id) {
        return tours.findById(id).orElseThrow(() -> ApiException.notFound("Tour not found"));
    }

    private void apply(TourPackage tour, TourRequest request) {
        tour.setTitle(request.title().trim());
        tour.setSlug(request.slug().trim());
        tour.setSummary(request.summary().trim());
        tour.setDescription(request.description().trim());
        tour.setDestination(request.destination().trim());
        tour.setCategory(request.category());
        tour.setDurationDays(request.durationDays());
        tour.setDurationNights(request.durationNights());
        tour.setMaxGuests(request.maxGuests());
        tour.setPriceLkr(request.priceLkr().setScale(2));
        tour.setDiscountPercent(zeroIfNull(request.discountPercent()));
        tour.setDepositPercent(zeroIfNull(request.depositPercent()));
        tour.setHighlights(request.highlights());
        tour.setItinerary(request.itinerary());
        tour.setIncludesList(request.includesList());
        tour.setExcludesList(request.excludesList());
        tour.setImageUrl(blankToNull(request.imageUrl()));
        tour.setFeatured(request.featured());
        tour.setActive(request.active());
    }

    private BigDecimal zeroIfNull(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value.setScale(2);
    }

    private String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }

    private int clampSize(int size) {
        if (size <= 0) {
            return 12;
        }
        return Math.min(size, MAX_PAGE_SIZE);
    }
}
