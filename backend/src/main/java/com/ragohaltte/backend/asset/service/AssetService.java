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
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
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
    private final RedisTemplate<String, Object> redisTemplate;
    private final com.ragohaltte.backend.common.service.GameStateService gameStateService;
    
    private static final String PRICE_KEY_PREFIX = "asset:price:";
    private static final String GAME_DATE_KEY = "GAME:CURRENT_DATE";

    public List<AssetResponse> getStocks(String assetType, String sector, String sort, String order) {
        // Get current game date
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        java.time.LocalDate currentDate = (dateObj != null) 
            ? java.time.LocalDate.parse(dateObj.toString()) 
            : gameStateService.getStartDate();
        
        List<Asset> assets;
        
        if (assetType != null && !assetType.equals("ALL")) {
            assets = assetRepository.findAllByAssetType(AssetType.valueOf(assetType));
        } else if (sector != null) {
            assets = assetRepository.findAllBySector(sector);
        } else {
            assets = assetRepository.findAll();
        }
        
        // Filter using Redis cache (much faster than DB queries!)
        List<AssetResponse> responses = new java.util.ArrayList<>();
        
        for (Asset asset : assets) {
            // Skip if listing date is after current date
            if (asset.getListingDate() != null && asset.getListingDate().isAfter(currentDate)) {
                continue;
            }
            
            // Check Redis cache first
            String key = PRICE_KEY_PREFIX + asset.getId();
            Map<String, Object> priceData = (Map<String, Object>) redisTemplate.opsForValue().get(key);
            
            AssetResponse.AssetResponseBuilder builder = AssetResponse.builder()
                .assetId(asset.getId())
                .code(asset.getCode())
                .assetType(asset.getAssetType())
                .sector(asset.getSector())
                .logoUrl(asset.getLogoUrl())
                .description(asset.getDescription());
                
            // Check if newly listed (within 7 days relative to Game Date)
            if (asset.getListingDate() != null) {
                java.time.LocalDate listingDate = asset.getListingDate();
                // isNew if listingDate is between [currentDate - 7, currentDate]
                boolean isNew = !listingDate.isAfter(currentDate) && !listingDate.isBefore(currentDate.minusDays(7));
                builder.isNew(isNew);
            } else {
                builder.isNew(false);
            }
            
            if (priceData != null) {
                // Use Redis data (already contains historical name from WebSocket)
                Object historicalName = priceData.get("name");
                Object currentPrice = priceData.get("currentPrice");
                Object changeRate = priceData.get("changeRate");
                Object changeAmount = priceData.get("changeAmount");
                
                // 히스토리컬 회사명 사용 (Redis 캐시에 이미 저장됨)
                if (historicalName != null) {
                    builder.name((String) historicalName);
                } else {
                    builder.name(asset.getName()); // Fallback
                }
                
                if (currentPrice != null) {
                    builder.currentPrice(BigDecimal.valueOf(((Number) currentPrice).longValue()));
                }
                if (changeRate != null) {
                    builder.changeRate(BigDecimal.valueOf(((Number) changeRate).doubleValue()));
                }
                if (changeAmount != null) {
                    builder.changeAmount(BigDecimal.valueOf(((Number) changeAmount).longValue()));
                }
                responses.add(builder.build());
            } else {
                // Fallback to DB if Redis is empty (e.g., server just started)
                List<PriceHistory> prices = priceHistoryRepository.findLatestByAssetBeforeDate(
                    asset, currentDate, PageRequest.of(0, 2)); // Fetch 2 to calculate change
                
                if (!prices.isEmpty()) {
                    PriceHistory latest = prices.get(0);
                    
                    // 히스토리컬 회사명 사용 (당시 시대 이름), null이면 현재 이름으로 fallback
                    builder.name(latest.getAssetNameSnapshot() != null 
                        ? latest.getAssetNameSnapshot() 
                        : asset.getName());
                    builder.currentPrice(latest.getPrice());
                    
                    if (prices.size() > 1) {
                        PriceHistory prev = prices.get(1);
                        BigDecimal diff = latest.getPrice().subtract(prev.getPrice());
                        BigDecimal rate = diff.divide(prev.getPrice(), 4, java.math.RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100));
                        
                        builder.changeAmount(diff);
                        builder.changeRate(rate);
                    } else {
                        builder.changeAmount(BigDecimal.ZERO);
                        builder.changeRate(BigDecimal.ZERO);
                    }
                    responses.add(builder.build());
                }
                // Skip if no price data at all
            }
        }
        
        return responses;
    }

    public AssetDetailResponse getStockDetail(Long assetId, String chartInterval, Integer chartLimit) {
        // ... (省略: 기존 코드 유지)
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new IllegalArgumentException("Asset not found"));

        // Get Game Date from Redis to prevent spoilers
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        // Default to a safe past date or handle null appropriately if game hasn't started
        java.time.LocalDate gameDate = (dateObj != null) ? java.time.LocalDate.parse(dateObj.toString()) : java.time.LocalDate.now();

        List<PriceHistory> history = priceHistoryRepository.findLatestByAssetIdAndDate(assetId, gameDate, PageRequest.of(0, chartLimit));
        List<News> news = newsRepository.findLatestByAssetIdAndDate(assetId, gameDate, PageRequest.of(0, 5));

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

        // 2. Fetch from DB (Fallback with Game Date Check)
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        java.time.LocalDate gameDate = (dateObj != null) 
            ? java.time.LocalDate.parse(dateObj.toString()) 
            : gameStateService.getStartDate(); // Default start date

        // Fix: Use findLatestByAssetIdAndDate to respect game time
        List<PriceHistory> history = priceHistoryRepository.findLatestByAssetIdAndDate(assetId, gameDate, PageRequest.of(0, 1));
        
        java.math.BigDecimal price = java.math.BigDecimal.ZERO;
        java.time.LocalDateTime timestamp = java.time.LocalDateTime.now();
        java.time.LocalDate marketDate = gameDate; // Use game date as market date context
        
        if (!history.isEmpty()) {
            PriceHistory latest = history.get(0);
            price = latest.getPrice();
            marketDate = latest.getMarketDate();
        } else {
            if (!assetRepository.existsById(assetId)) {
                throw new IllegalArgumentException("Asset not found");
            }
            // If asset exists but no price history for this date (e.g. before listing), price is 0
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
        if (priceObj == null) return java.math.BigDecimal.ZERO;
        return new java.math.BigDecimal(priceObj.toString());
    }
}
