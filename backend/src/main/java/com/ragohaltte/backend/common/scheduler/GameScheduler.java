package com.ragohaltte.backend.common.scheduler;

import com.ragohaltte.backend.asset.dto.AssetResponse;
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
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Component
@EnableScheduling
@RequiredArgsConstructor
public class GameScheduler {

    private final PriceHistoryRepository priceHistoryRepository;
    private final NewsRepository newsRepository;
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
    }

    public void stopGame() {
        isRunning.set(false);
        log.info("Game Stopped/Paused");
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
        status.put("isRunning", isRunning.get());
        status.put("autoStopDate", autoStopDate);
        
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        status.put("currentDate", dateObj != null ? dateObj.toString() : START_DATE.toString());
        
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

        // 3. Fetch Prices for this Date
        List<PriceHistory> prices = priceHistoryRepository.findAllByMarketDate(currentDate);
        if (!prices.isEmpty()) {
            java.util.List<Map<String, Object>> assetList = new java.util.ArrayList<>();
            for (PriceHistory price : prices) {
                // Update Redis Cache
                String key = ASSET_PRICE_KEY_PREFIX + price.getAsset().getId();
                Map<String, Object> data = new HashMap<>();
                data.put("id", price.getAsset().getId());
                data.put("code", price.getAsset().getCode());
                data.put("name", price.getAsset().getName());
                data.put("currentPrice", price.getPrice()); // Use legacy price
                data.put("changeRate", 0.0); // Calculate change rate if needed
                data.put("timestamp", java.time.LocalDateTime.now().toString());
                data.put("marketDate", currentDate.toString());
                
                redisTemplate.opsForValue().set(key, data, 10, TimeUnit.SECONDS);

                // Add to list for bulk broadcast (dashboard)
                assetList.add(data);

                // Broadcast Individual Price (if needed for detail page)
                messagingTemplate.convertAndSend("/topic/assets/" + price.getAsset().getId(), data);
            }
            // Broadcast All Assets (for Dashboard)
            messagingTemplate.convertAndSend("/topic/assets", assetList);
            
            log.info("Updated prices for {} assets.", prices.size());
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
