package com.ragohaltte.backend.asset.service;

import com.ragohaltte.backend.asset.dto.AssetDetailResponse;
import com.ragohaltte.backend.asset.dto.AssetResponse;
import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.asset.enums.AssetType;
import com.ragohaltte.backend.asset.repository.AssetRepository;
import com.ragohaltte.backend.news.entity.News;
import com.ragohaltte.backend.news.repository.NewsRepository;
import com.ragohaltte.backend.price.entity.PriceHistory;
import com.ragohaltte.backend.price.repository.PriceHistoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AssetService {
    private final AssetRepository assetRepository;
    private final PriceHistoryRepository priceHistoryRepository;
    private final NewsRepository newsRepository;

    public List<AssetResponse> getStocks(String assetType, String sector, String sort, String order) {
        List<Asset> assets;
        
        if (assetType != null && !assetType.equals("ALL")) {
            assets = assetRepository.findAllByAssetType(AssetType.valueOf(assetType));
        } else if (sector != null) {
            assets = assetRepository.findAllBySector(sector);
        } else {
            assets = assetRepository.findAll();
        }
        
        return assets.stream()
                .map(AssetResponse::from)
                .collect(Collectors.toList());
    }

    public AssetDetailResponse getStockDetail(Long assetId, String chartInterval, Integer chartLimit) {
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new IllegalArgumentException("Asset not found"));

        // Fetch limited history and news
        List<PriceHistory> history = priceHistoryRepository.findLatestByAssetId(assetId, PageRequest.of(0, chartLimit));
        List<News> news = newsRepository.findLatestByAssetId(assetId, PageRequest.of(0, 5)); // Latest 5 news

        return AssetDetailResponse.of(AssetResponse.from(asset), history, news);
    }

    public List<AssetResponse> getNewListings(Integer days) {
        java.time.LocalDate date = java.time.LocalDate.now().minusDays(days);
        List<Asset> assets = assetRepository.findByListingDateAfter(date);
        
        return assets.stream()
                .map(AssetResponse::from)
                .collect(Collectors.toList());
    }

    public Map<String, Object> getCurrentPrice(Long assetId) {
        List<PriceHistory> history = priceHistoryRepository.findLatestByAssetId(assetId, PageRequest.of(0, 1));
        java.math.BigDecimal price = java.math.BigDecimal.ZERO;
        java.time.LocalDateTime timestamp = java.time.LocalDateTime.now();
        java.time.LocalDate marketDate = java.time.LocalDate.now();
        
        if (!history.isEmpty()) {
            PriceHistory latest = history.get(0);
            price = latest.getPrice();
            marketDate = latest.getMarketDate();
            // Since we removed recordedAt, use current server time or default
        } else {
            // Check Asset exist
            if (!assetRepository.existsById(assetId)) {
                throw new IllegalArgumentException("Asset not found");
            }
        }

        Map<String, Object> data = new java.util.HashMap<>();
        data.put("assetId", assetId);
        data.put("currentPrice", price);
        data.put("timestamp", timestamp);
        data.put("marketDate", marketDate);
        return data; // Simple Map return or create a DTO if preferred
    }
}
