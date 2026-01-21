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

    @Scheduled(fixedRate = 7000) // 7 seconds = 1 Day
    @Transactional
    public void proceedGameTime() {
        // 1. Get Current Game Date from Redis
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        LocalDate currentDate = START_DATE;
        
        if (dateObj != null) {
            currentDate = LocalDate.parse(dateObj.toString());
            currentDate = currentDate.plusDays(1);
        }

        // 2. Save Next Date to Redis
        redisTemplate.opsForValue().set(GAME_DATE_KEY, currentDate.toString());
        log.info(">>>> Game Date progressed to: {}", currentDate);

        // 3. Fetch Prices for this Date
        List<PriceHistory> prices = priceHistoryRepository.findAllByMarketDate(currentDate);
        if (!prices.isEmpty()) {
            for (PriceHistory price : prices) {
                // Update Redis Cache
                String key = ASSET_PRICE_KEY_PREFIX + price.getAsset().getId();
                Map<String, Object> data = new HashMap<>();
                data.put("assetId", price.getAsset().getId());
                data.put("currentPrice", price.getPrice());
                data.put("timestamp", java.time.LocalDateTime.now().toString());
                data.put("marketDate", currentDate.toString());
                
                redisTemplate.opsForValue().set(key, data, 10, TimeUnit.SECONDS);

                // Broadcast Price
                messagingTemplate.convertAndSend("/topic/assets/" + price.getAsset().getId(), data);
            }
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
                
                messagingTemplate.convertAndSend("/topic/news/" + news.getAsset().getId(), newsData);
            }
            log.info("Broadcasted {} news items.", newsList.size());
        }
    }
}
