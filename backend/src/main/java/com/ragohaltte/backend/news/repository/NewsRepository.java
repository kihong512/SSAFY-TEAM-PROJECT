package com.ragohaltte.backend.news.repository;

import com.ragohaltte.backend.news.entity.News;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface NewsRepository extends JpaRepository<News, Long> {

    // Find latest news by assetId
    @Query("SELECT n FROM News n WHERE n.asset.id = :assetId ORDER BY n.marketDate DESC")
    List<News> findLatestByAssetId(Long assetId, Pageable pageable);

    @Query("SELECT n FROM News n WHERE n.asset.id = :assetId AND n.marketDate <= :marketDate ORDER BY n.marketDate DESC")
    List<News> findLatestByAssetIdAndDate(Long assetId, LocalDate marketDate, Pageable pageable);

    List<News> findAllByMarketDate(LocalDate marketDate);

    @Query("SELECT n FROM News n LEFT JOIN FETCH n.asset WHERE n.marketDate = :marketDate")
    List<News> findAllByMarketDateWithAsset(
            @org.springframework.data.repository.query.Param("marketDate") LocalDate marketDate);

    // Find news between two dates
    @Query("SELECT n FROM News n LEFT JOIN FETCH n.asset WHERE n.marketDate BETWEEN :startDate AND :endDate ORDER BY n.marketDate DESC")
    List<News> findByMarketDateBetween(
            @org.springframework.data.repository.query.Param("startDate") LocalDate startDate,
            @org.springframework.data.repository.query.Param("endDate") LocalDate endDate);

    boolean existsByAssetAndMarketDate(com.ragohaltte.backend.asset.entity.Asset asset, LocalDate marketDate);
}
