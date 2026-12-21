package lk.touristpay.repository;

import lk.touristpay.domain.TourCategory;
import lk.touristpay.domain.TourPackage;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.Optional;

@Repository
public interface TourPackageRepository extends JpaRepository<TourPackage, Long> {

    Optional<TourPackage> findBySlug(String slug);

    boolean existsBySlug(String slug);

    @Query("""
            select t from TourPackage t
            where t.active = true
              and (:search is null or lower(t.title) like lower(concat('%', :search, '%'))
                                or lower(t.destination) like lower(concat('%', :search, '%'))
                                or lower(t.summary) like lower(concat('%', :search, '%')))
              and (:category is null or t.category = :category)
              and (:minPrice is null or t.priceLkr >= :minPrice)
              and (:maxPrice is null or t.priceLkr <= :maxPrice)
              and (:maxDuration is null or t.durationDays <= :maxDuration)
            """)
    Page<TourPackage> search(@Param("search") String search,
                             @Param("category") TourCategory category,
                             @Param("minPrice") BigDecimal minPrice,
                             @Param("maxPrice") BigDecimal maxPrice,
                             @Param("maxDuration") Integer maxDuration,
                             Pageable pageable);

    java.util.List<TourPackage> findTop6ByActiveTrueAndFeaturedTrueOrderByRatingDesc();

    long countByActiveTrue();
}
