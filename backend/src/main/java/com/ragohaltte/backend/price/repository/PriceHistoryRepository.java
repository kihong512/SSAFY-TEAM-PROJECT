package com.ragohaltte.backend.price.repository;

import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.price.entity.PriceHistory;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface PriceHistoryRepository extends JpaRepository<PriceHistory, Long> {
    
    // Find history by assetId and date range (optional) or limit
    @Query("SELECT p FROM PriceHistory p WHERE p.asset.id = :assetId ORDER BY p.marketDate DESC")
    List<PriceHistory> findLatestByAssetId(Long assetId, Pageable pageable);

    @Query("SELECT p FROM PriceHistory p WHERE p.asset.id = :assetId AND p.marketDate <= :marketDate ORDER BY p.marketDate DESC")
    List<PriceHistory> findLatestByAssetIdAndDate(Long assetId, LocalDate marketDate, Pageable pageable);

    List<PriceHistory> findAllByMarketDate(LocalDate marketDate);
    
    // Find specific asset price on a specific date
    Optional<PriceHistory> findByAssetAndMarketDate(Asset asset, LocalDate marketDate);
    
    // Find the latest price for an asset before or on a specific date
    @Query("SELECT p FROM PriceHistory p WHERE p.asset = :asset AND p.marketDate <= :date ORDER BY p.marketDate DESC")
    List<PriceHistory> findLatestByAssetBeforeDate(Asset asset, LocalDate date, Pageable pageable);

    @Query("SELECT MAX(p.marketDate) FROM PriceHistory p WHERE p.marketDate <= :date")
    LocalDate findLatestMarketDateBefore(LocalDate date);
}
