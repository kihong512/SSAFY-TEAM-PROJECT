package com.ragohaltte.backend.price.repository;

import com.ragohaltte.backend.price.entity.PriceHistory;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface PriceHistoryRepository extends JpaRepository<PriceHistory, Long> {
    
    // Find history by assetId and date range (optional) or limit
    @Query("SELECT p FROM PriceHistory p WHERE p.asset.id = :assetId ORDER BY p.marketDate DESC")
    List<PriceHistory> findLatestByAssetId(Long assetId, Pageable pageable);

    @Query("SELECT p FROM PriceHistory p WHERE p.asset.id = :assetId AND p.marketDate <= :marketDate ORDER BY p.marketDate DESC")
    List<PriceHistory> findLatestByAssetIdAndDate(Long assetId, LocalDate marketDate, Pageable pageable);

    List<PriceHistory> findAllByMarketDate(LocalDate marketDate);
}
