package com.ragohaltte.backend.common.scheduler;

import com.ragohaltte.backend.asset.dto.AssetResponse;
import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.asset.repository.AssetRepository;
import com.ragohaltte.backend.news.entity.News;
import com.ragohaltte.backend.news.repository.NewsRepository;
import com.ragohaltte.backend.price.entity.PriceHistory;
import com.ragohaltte.backend.price.repository.PriceHistoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.Optional;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Component
@EnableScheduling
@RequiredArgsConstructor
public class GameScheduler {

    private final PriceHistoryRepository priceHistoryRepository;
    private final NewsRepository newsRepository;
    private final AssetRepository assetRepository;
    private final RedisTemplate<String, Object> redisTemplate;
    private final SimpMessagingTemplate messagingTemplate;

    private static final String GAME_DATE_KEY = "GAME:CURRENT_DATE";
    private static final String ASSET_PRICE_KEY_PREFIX = "asset:price:";
    private static final LocalDate START_DATE = LocalDate.of(2023, 1, 1); // Mock Start Date

    private AtomicBoolean isRunning = new AtomicBoolean(false);
    private LocalDate autoStopDate = null;

    public void startGame() {
        isRunning.set(true);
        log.info("Game Started/Resumed");
        messagingTemplate.convertAndSend("/topic/game-status", Map.of(
            "isPlaying", true,
            "gameDate", getCurrentGameDate()
        ));
    }

    @jakarta.annotation.PostConstruct
    public void init() {
        startGame(); // Auto-start on boot for development/demo
    }

    public void stopGame() {
        isRunning.set(false);
        log.info("Game Stopped/Paused");
        messagingTemplate.convertAndSend("/topic/game-status", Map.of(
            "isPlaying", false,
            "gameDate", getCurrentGameDate()
        ));
    }

    private String getCurrentGameDate() {
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        return dateObj != null ? dateObj.toString() : START_DATE.toString();
    }

    public void setAutoStopDate(LocalDate date) {
        this.autoStopDate = date;
    }

    public void setGameDate(LocalDate date) {
        redisTemplate.opsForValue().set(GAME_DATE_KEY, date.toString());
        log.info("Game Date manually set to: {}", date);
        messagingTemplate.convertAndSend("/topic/game-date", date.toString());
    }

    public Map<String, Object> getStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("isPlaying", isRunning.get()); // Key matching frontend
        status.put("autoStopDate", autoStopDate);
        
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        status.put("currentDate", dateObj != null ? dateObj.toString() : START_DATE.toString());
        status.put("gameDate", dateObj != null ? dateObj.toString() : START_DATE.toString()); // Compat
        
        return status;
    }

    @Scheduled(fixedRate = 7000) // 7 seconds = 1 Day
    @Transactional
    public void proceedGameTime() {
        if (!isRunning.get()) {
            return;
        }

        // 1. Get Current Game Date from Redis
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        LocalDate currentDate = START_DATE;
        
        if (dateObj != null) {
            currentDate = LocalDate.parse(dateObj.toString());
            
            // Check Auto Stop
            if (autoStopDate != null && (currentDate.isEqual(autoStopDate) || currentDate.isAfter(autoStopDate))) {
                stopGame();
                log.info("Game Auto-Stopped at date: {}", currentDate);
                return;
            }
            
            currentDate = currentDate.plusDays(1);
        }

        // 2. Save Next Date to Redis
        redisTemplate.opsForValue().set(GAME_DATE_KEY, currentDate.toString());
        log.info(">>>> Game Date progressed to: {}", currentDate);

        // Broadcast Game Date
        messagingTemplate.convertAndSend("/topic/game-date", currentDate.toString());

        // 3. Fetch and Broadcast All Listed Assets with Latest Prices
        LocalDate previousDate = currentDate.minusDays(1);
        final LocalDate finalCurrentDate = currentDate; // For lambda
        
        // Get all assets
        List<Asset> allAssets = assetRepository.findAll();
        
        if (!allAssets.isEmpty()) {
            java.util.List<Map<String, Object>> assetList = new java.util.ArrayList<>();
            
            for (Asset asset : allAssets) {
                // Check if asset has listingDate and is not listed yet
                if (asset.getListingDate() != null && asset.getListingDate().isAfter(finalCurrentDate)) {
                    // Skip assets not yet listed
                    continue;
                }
                
                // Try to get current date price first
                Optional<PriceHistory> currentPrice = priceHistoryRepository
                    .findByAssetAndMarketDate(asset, currentDate);
                
                PriceHistory price;
                if (currentPrice.isPresent()) {
                    price = currentPrice.get();
                } else {
                    // If no data for current date, get the latest available price
                    List<PriceHistory> latestPrices = priceHistoryRepository
                        .findLatestByAssetBeforeDate(asset, finalCurrentDate, 
                            org.springframework.data.domain.PageRequest.of(0, 1));
                    price = latestPrices.isEmpty() ? null : latestPrices.get(0);
                }
                
                // Skip if no price data at all (not yet listed or no historical data)
                if (price == null) {
                    continue;
                }
                
                // Calculate change rate and change amount
                PriceHistory previousPrice = priceHistoryRepository
                    .findByAssetAndMarketDate(asset, previousDate)
                    .orElse(null);
                
                double changeRate = 0.0;
                long changeAmount = 0;
                
                if (previousPrice != null) {
                    java.math.BigDecimal priceDiff = price.getPrice().subtract(previousPrice.getPrice());
                    changeAmount = priceDiff.longValue();
                    
                    changeRate = priceDiff
                        .divide(previousPrice.getPrice(), 4, java.math.RoundingMode.HALF_UP)
                        .multiply(java.math.BigDecimal.valueOf(100))
                        .doubleValue();
                }
                
                // Build data
                Map<String, Object> data = new HashMap<>();
                data.put("assetId", asset.getId());
                data.put("code", asset.getCode());
                data.put("name", asset.getName());
                data.put("currentPrice", price.getPrice().longValue());
                data.put("changeRate", Math.round(changeRate * 100.0) / 100.0);
                data.put("changeAmount", changeAmount);
                data.put("timestamp", java.time.LocalDateTime.now().toString());
                data.put("marketDate", price.getMarketDate().toString());
                
                // Update Redis Cache
                String key = ASSET_PRICE_KEY_PREFIX + asset.getId();
                redisTemplate.opsForValue().set(key, data, 10, TimeUnit.SECONDS);

                // Add to broadcast list
                assetList.add(data);

                // Broadcast Individual Price
                messagingTemplate.convertAndSend("/topic/assets/" + asset.getId(), data);
            }
            
            // Broadcast All Assets
            messagingTemplate.convertAndSend("/topic/assets", assetList);
            
            log.info("Broadcasted {} listed assets with latest prices.", assetList.size());
        }

        // 4. Fetch News for this Date
        List<News> newsList = newsRepository.findAllByMarketDate(currentDate);
        if (!newsList.isEmpty()) {
            for (News news : newsList) {
                // Broadcast News
                Map<String, Object> newsData = new HashMap<>();
                newsData.put("newsId", news.getId());
                newsData.put("title", news.getTitle());
                newsData.put("marketDate", currentDate.toString());
                
                messagingTemplate.convertAndSend("/topic/news", newsData); // Broadcast to global news topic
            }
            log.info("Broadcasted {} news items.", newsList.size());
        }
    }
}
