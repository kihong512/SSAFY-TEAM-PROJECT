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
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AssetService {

    private static final String PRICE_KEY_PREFIX = "asset:price:";
    private static final String GAME_DATE_KEY = "GAME:CURRENT_DATE";
    private final AssetRepository assetRepository;
    private final PriceHistoryRepository priceHistoryRepository;
    private final NewsRepository newsRepository;
    private final RedisTemplate<String, Object> redisTemplate;

    public List<AssetResponse> getStocks(String assetType, String sector, String sort,
        String order) {
        // Get current game date
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        java.time.LocalDate currentDate = (dateObj != null)
            ? java.time.LocalDate.parse(dateObj.toString())
            : java.time.LocalDate.of(2023, 1, 1);

        List<Asset> assets;

        if (assetType != null && !assetType.equals("ALL")) {
            assets = assetRepository.findAllByAssetType(AssetType.valueOf(assetType));
        } else if (sector != null) {
            assets = assetRepository.findAllBySector(sector);
        } else {
            assets = assetRepository.findAll();
        }

        // Filter using Redis cache (much faster than DB queries!)
        return assets.stream()
            .filter(asset -> {
                // Skip if listing date is after current date
                if (asset.getListingDate() != null && asset.getListingDate().isAfter(currentDate)) {
                    return false;
                }

                // Check Redis cache - if GameScheduler broadcasted this asset, it has valid price
                String key = PRICE_KEY_PREFIX + asset.getId();
                return redisTemplate.hasKey(key);
            })
            .map(asset -> {
                // Get price from Redis cache
                String key = PRICE_KEY_PREFIX + asset.getId();
                Map<String, Object> priceData = (Map<String, Object>) redisTemplate.opsForValue()
                    .get(key);

                AssetResponse response = AssetResponse.from(asset);
                if (priceData != null) {
                    Object currentPrice = priceData.get("currentPrice");
                    Object changeRate = priceData.get("changeRate");
                    Object changeAmount = priceData.get("changeAmount");

                    if (currentPrice != null) {
                        response.setCurrentPrice(
                            BigDecimal.valueOf(((Number) currentPrice).longValue()));
                    }
                    if (changeRate != null) {
                        response.setChangeRate(
                            BigDecimal.valueOf(((Number) changeRate).doubleValue()));
                    }
                    if (changeAmount != null) {
                        response.setChangeAmount(
                            BigDecimal.valueOf(((Number) changeAmount).longValue()));
                    }
                }
                return response;
            })
            .collect(Collectors.toList());
    }

    public AssetDetailResponse getStockDetail(Long assetId, String chartInterval,
        Integer chartLimit) {
        // ... (省略: 기존 코드 유지)
        Asset asset = assetRepository.findById(assetId)
            .orElseThrow(() -> new IllegalArgumentException("Asset not found"));

        // Get Game Date from Redis to prevent spoilers
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        // Default to a safe past date or handle null appropriately if game hasn't started
        java.time.LocalDate gameDate =
            (dateObj != null) ? java.time.LocalDate.parse(dateObj.toString())
                : java.time.LocalDate.now();

        List<PriceHistory> history = priceHistoryRepository.findLatestByAssetIdAndDate(assetId,
            gameDate, PageRequest.of(0, chartLimit));
        List<News> news = newsRepository.findLatestByAssetIdAndDate(assetId, gameDate,
            PageRequest.of(0, 5));

        return AssetDetailResponse.of(AssetResponse.from(asset), history, news);
    }

    public List<AssetResponse> getNewListings(Integer days) {
        // ... (省略: 기존 코드 유지)
        java.time.LocalDate date = java.time.LocalDate.now().minusDays(days);
        List<Asset> assets = assetRepository.findByListingDateAfter(date);

        return assets.stream()
            .map(AssetResponse::from)
            .collect(Collectors.toList());
    }

    public Map<String, Object> getCurrentPrice(Long assetId) {
        String key = PRICE_KEY_PREFIX + assetId;

        // 1. Check Redis Cache
        Object cachedPrice = redisTemplate.opsForValue().get(key);
        if (cachedPrice != null) {
            return (Map<String, Object>) cachedPrice;
        }

        // 2. Fetch from DB
        List<PriceHistory> history = priceHistoryRepository.findLatestByAssetId(assetId,
            PageRequest.of(0, 1));
        java.math.BigDecimal price = java.math.BigDecimal.ZERO;
        java.time.LocalDateTime timestamp = java.time.LocalDateTime.now();
        java.time.LocalDate marketDate = java.time.LocalDate.now();

        if (!history.isEmpty()) {
            PriceHistory latest = history.get(0);
            price = latest.getPrice();
            marketDate = latest.getMarketDate();
        } else {
            if (!assetRepository.existsById(assetId)) {
                throw new IllegalArgumentException("Asset not found");
            }
        }

        Map<String, Object> data = new java.util.HashMap<>();
        data.put("assetId", assetId);
        data.put("currentPrice", price);
        data.put("timestamp", timestamp.toString()); // JSON
        data.put("marketDate", marketDate.toString());

        // 3. Cache to Redis (TTL 5 seconds)
        redisTemplate.opsForValue().set(key, data, 5, java.util.concurrent.TimeUnit.SECONDS);

        return data;
    }

    public java.math.BigDecimal getCurrentPriceValue(Long assetId) {
        Map<String, Object> data = getCurrentPrice(assetId);
        Object priceObj = data.get("currentPrice");
        if (priceObj == null) {
            return java.math.BigDecimal.ZERO;
        }
        return new java.math.BigDecimal(priceObj.toString());
    }
}
