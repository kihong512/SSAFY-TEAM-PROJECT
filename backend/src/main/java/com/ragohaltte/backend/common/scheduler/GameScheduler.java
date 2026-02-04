package com.ragohaltte.backend.common.scheduler;

import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.asset.repository.AssetRepository;
import com.ragohaltte.backend.news.entity.News;
import com.ragohaltte.backend.news.repository.NewsRepository;
import com.ragohaltte.backend.price.entity.PriceHistory;
import com.ragohaltte.backend.price.repository.PriceHistoryRepository;
import com.ragohaltte.backend.snapshot.service.SnapshotService;
import com.ragohaltte.backend.common.service.GameStateService;
import com.ragohaltte.backend.common.entity.GameState;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.TimeUnit;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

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
    private final SnapshotService snapshotService;
    private final com.ragohaltte.backend.user.service.UserService userService;
    private final com.ragohaltte.backend.user.repository.UserRepository userRepository;
    private final com.ragohaltte.backend.user.service.RankingService rankingService; // Injected
    private final com.ragohaltte.backend.common.socket.ActiveUserManager activeUserManager; // Injected
    private final org.springframework.scheduling.TaskScheduler taskScheduler; // Injected TaskScheduler
    private final GameStateService gameStateService;

    private static final String GAME_DATE_KEY = "GAME:CURRENT_DATE";
    private static final String ASSET_PRICE_KEY_PREFIX = "asset:price:";
    private static final LocalDate START_DATE = LocalDate.of(2023, 1, 1); // Mock Start Date

    private java.util.concurrent.atomic.AtomicBoolean isRunning = new java.util.concurrent.atomic.AtomicBoolean(false);
    private LocalDate autoStopDate = null;
    private int gameSpeedSeconds = 26; // Default 26 seconds
    private java.util.concurrent.ScheduledFuture<?> scheduledFuture;

    // Track the start time of the current day for client synchronization
    private long lastDayStartTimeMillis = 0;

    public void startGame() {
        if (isRunning.get())
            return;
        gameStateService.setPlaying(true);
        isRunning.set(true);

        // When starting/resuming, we treat "now" as the start of the current day cycle
        // to simplify sync logic for the first detailed tick.
        // Ideally we would persist this too, but for now this is a good approximation
        // for resume.
        this.lastDayStartTimeMillis = System.currentTimeMillis();

        startScheduling();
        log.info("Game Started/Resumed with speed: {}s", gameSpeedSeconds);
        messagingTemplate.convertAndSend("/topic/game-status", getStatus());
    }

    @jakarta.annotation.PostConstruct
    public void init() {
        // Restore State from DB
        GameState state = gameStateService.getOrCreateState();

        this.gameSpeedSeconds = state.getGameSpeed();
        this.autoStopDate = state.getAutoStopDate();

        // Restore Redis Date from DB (Source of Truth)
        redisTemplate.opsForValue().set(GAME_DATE_KEY, state.getGameDate().toString());

        log.info(">>>> Game State Restored: Date={}, Speed={}, IsPlaying={}",
                state.getGameDate(), state.getGameSpeed(), state.getIsPlaying());

        // Resume if it was playing
        if (Boolean.TRUE.equals(state.getIsPlaying())) {
            log.info(">>>> Resuming game from persisted state...");
            // Manually set true to avoid double DB write in startGame (optimization)
            isRunning.set(true);
            // On hard restart, we restart the tick.
            this.lastDayStartTimeMillis = System.currentTimeMillis();
            startScheduling();
        }
    }

    public void stopGame() {
        gameStateService.setPlaying(false);
        isRunning.set(false);
        stopScheduling();
        log.info("Game Stopped/Paused");
        messagingTemplate.convertAndSend("/topic/game-status", getStatus());
    }

    public LocalDate getCurrentGameDate() {
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        String dateStr = dateObj != null ? dateObj.toString() : START_DATE.toString();
        return LocalDate.parse(dateStr);
    }

    public void setAutoStopDate(LocalDate date) {
        gameStateService.setAutoStopDate(date);
        this.autoStopDate = date;
    }

    public void setGameDate(LocalDate date) {
        gameStateService.setGameDate(date);
        redisTemplate.opsForValue().set(GAME_DATE_KEY, date.toString());
        // Reset day start time logically
        this.lastDayStartTimeMillis = System.currentTimeMillis();

        log.info("Game Date manually set to: {}", date);
        messagingTemplate.convertAndSend("/topic/game-date", date.toString());
        // Force status update to sync progress bar
        messagingTemplate.convertAndSend("/topic/game-status", getStatus());
    }

    public void setGameSpeed(int seconds) {
        gameStateService.setGameSpeed(seconds);
        this.gameSpeedSeconds = seconds;
        // On speed change, we essentially restart the tick timer logic to avoid
        // movement jumps
        this.lastDayStartTimeMillis = System.currentTimeMillis();

        if (isRunning.get()) {
            startScheduling(); // Restart with new speed
        }
        log.info("Game Speed set to: {} seconds", seconds);
        messagingTemplate.convertAndSend("/topic/game-status", getStatus());
    }

    private void startScheduling() {
        stopScheduling();
        scheduledFuture = taskScheduler.scheduleAtFixedRate(this::proceedGameTime,
                java.time.Duration.ofSeconds(gameSpeedSeconds));
    }

    private void stopScheduling() {
        if (scheduledFuture != null) {
            scheduledFuture.cancel(false);
            scheduledFuture = null;
        }
    }

    public Map<String, Object> getStatus() {
        Map<String, Object> status = new HashMap<>();
        status.put("isPlaying", isRunning.get());
        status.put("autoStopDate", autoStopDate);
        status.put("gameSpeed", gameSpeedSeconds);
        status.put("gameDate", getCurrentGameDate().toString());

        // Time Synchronization Fields
        status.put("serverTime", System.currentTimeMillis());
        status.put("dayStartTime", lastDayStartTimeMillis);
        status.put("initialCapital", gameStateService.getInitialCapital());

        return status;
    }

    // Removed @Scheduled
    public void proceedGameTime() {
        if (!isRunning.get()) {
            return;
        }

        try {
            // Update Start Time for this new day
            this.lastDayStartTimeMillis = System.currentTimeMillis();

            // 1. Get Current Game Date from Redis (Primary Cache)
            Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
            LocalDate currentDate;

            if (dateObj != null) {
                currentDate = LocalDate.parse(dateObj.toString());
            } else {
                // cache miss fallback: fetch from DB
                log.warn("Redis Game Date missing, fetching from DB...");
                GameState state = gameStateService.getOrCreateState();
                currentDate = state.getGameDate();
            }

            // Check Auto Stop
            if (autoStopDate != null && (currentDate.isEqual(autoStopDate) || currentDate.isAfter(autoStopDate))) {
                stopGame();
                log.info("Game Auto-Stopped at date: {}", currentDate);
                return;
            }

            currentDate = currentDate.plusDays(1);

            // 4. Create Monthly Snapshot if 1st day of month
            log.info("🗓️ Checking snapshot condition: Day of month = {}", currentDate.getDayOfMonth());
            if (currentDate.getDayOfMonth() == 1) {
                log.info("✅ It's the 1st! Calling createMonthlySnapshots for {}", currentDate);
                try {
                    snapshotService.createMonthlySnapshots(currentDate);
                    log.info("✅ createMonthlySnapshots() called successfully");
                } catch (Exception e) {
                    log.error("❌ Failed to create monthly snapshots: {}", e.getMessage(), e);
                }
            } else {
                log.debug("⏭️ Not 1st day, skipping snapshot creation");
            }

            // 2. Save Next Date to Redis AND DB
            redisTemplate.opsForValue().set(GAME_DATE_KEY, currentDate.toString());
            gameStateService.setGameDate(currentDate);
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
                
                // 최적화: 공통 메타데이터를 루프 밖에서 한 번만 생성
                String timestamp = java.time.LocalDateTime.now().toString();
                String marketDateStr = currentDate.toString();

                for (Asset asset : allAssets) {
                    // Check if asset has listingDate and is not listed yet
                    if (asset.getListingDate() != null && asset.getListingDate()
                            .isAfter(finalCurrentDate)) {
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
                    // Use findLatestByAssetBeforeDate to handle weekends/holidays (e.g. if Today is Monday, previous is Friday)
                    List<PriceHistory> prevList = priceHistoryRepository
                            .findLatestByAssetBeforeDate(asset, price.getMarketDate().minusDays(1),
                                    org.springframework.data.domain.PageRequest.of(0, 1));
                    PriceHistory previousPrice = prevList.isEmpty() ? null : prevList.get(0);

                    double changeRate = 0.0;
                    long changeAmount = 0;

                    if (previousPrice != null) {
                        java.math.BigDecimal priceDiff = price.getPrice()
                                .subtract(previousPrice.getPrice());
                        changeAmount = priceDiff.longValue();

                        changeRate = priceDiff
                                .divide(previousPrice.getPrice(), 4, java.math.RoundingMode.HALF_UP)
                                .multiply(java.math.BigDecimal.valueOf(100))
                                .doubleValue();
                    }

                    // Calculate isNew
                    boolean isNew = false;
                    if (asset.getListingDate() != null) {
                        LocalDate listingDate = asset.getListingDate();
                        // isNew if within 7 days
                        isNew = !listingDate.isAfter(currentDate) && !listingDate.isBefore(currentDate.minusDays(7));

                        // Generate News if TODAY is the listing date
                        if (listingDate.isEqual(currentDate)) {
                            // Check if news already exists to avoid duplicates (optional but good)
                            boolean newsExists = newsRepository.existsByAssetAndMarketDate(asset, currentDate);
                            News newsToBroadcast = null;

                            if (!newsExists) {
                                News newListingNews = News.builder()
                                        .asset(asset)
                                        .title("[" + asset.getName() + "] 신규 상장! 거래가 시작되었습니다.")
                                        .fluctuationRate(java.math.BigDecimal.ZERO)
                                        .marketDate(currentDate)
                                        .build();
                                newsRepository.save(newListingNews);
                                newsToBroadcast = newListingNews;
                                log.info("generated new listing news for {}", asset.getName());
                            } else {
                                log.info("News already exists for {}, broadcasting anyway.", asset.getName());
                            }

                            // Broadcast Immediately (Always, even if exists)
                            Map<String, Object> newsData = new HashMap<>();
                            long newsId = (newsToBroadcast != null) ? newsToBroadcast.getId()
                                    : System.currentTimeMillis();

                            newsData.put("newsId", newsId);
                            newsData.put("title", "[" + asset.getName() + "] 신규 상장! 거래가 시작되었습니다.");
                            newsData.put("marketDate", currentDate.toString());
                            newsData.put("assetId", asset.getId());
                            newsData.put("sector", asset.getSector());
                            messagingTemplate.convertAndSend("/topic/news", newsData);
                        }
                    }

                    // Calculate isActive (Market Open for this asset)
                    // If the price date is BEFORE the current game date, it means no trading happened today (Closed/Holiday)
                    boolean isActive = price.getMarketDate().isEqual(currentDate);

                    // Build data
                    Map<String, Object> data = new HashMap<>();
                    data.put("assetId", asset.getId());
                    data.put("code", asset.getCode());
                    // 히스토리컬 회사명 사용 (당시 시대 이름), null이면 현재 이름으로 fallback
                    data.put("name", price.getAssetNameSnapshot() != null 
                        ? price.getAssetNameSnapshot() 
                        : asset.getName());
                    data.put("currentPrice", price.getPrice().longValue());
                    data.put("changeRate", Math.round(changeRate * 100.0) / 100.0);
                    data.put("changeAmount", changeAmount);
                    data.put("timestamp", timestamp); // 재사용
                    data.put("marketDate", marketDateStr); // 재사용
                    data.put("isNew", isNew);
                    data.put("isActive", isActive); // True if traded today, False if stale (Weekend/Holiday)
                    data.put("sector", asset.getSector()); // 섹터 정보 추가 (로고 매핑용)

                    // Update Redis Cache (동적 TTL: 게임 속도 + 5초 여유)
                    String key = ASSET_PRICE_KEY_PREFIX + asset.getId();
                    redisTemplate.opsForValue().set(key, data, gameSpeedSeconds + 5, TimeUnit.SECONDS);

                    // Add to broadcast list
                    assetList.add(data);

                    // 최적화: 개별 브로드캐스트 제거 (클라이언트가 구독하지 않음)
                    // messagingTemplate.convertAndSend("/topic/assets/" + asset.getId(), data);
                }

                // 6. Broadcast All Assets
                messagingTemplate.convertAndSend("/topic/assets", assetList);
                log.info(">>>> Broadcasted {} assets.", assetList.size());

                // 7. Real-time Ranking Broadcast (Optimized)
                broadcastRankings();
            }

            // 4. Fetch News for this Date
            List<News> newsList = newsRepository.findAllByMarketDateWithAsset(currentDate);
            if (!newsList.isEmpty()) {
                for (News news : newsList) {
                    // Broadcast News
                    Map<String, Object> newsData = new HashMap<>();
                    newsData.put("newsId", news.getId());
                    newsData.put("title", news.getTitle());
                    newsData.put("marketDate", currentDate.toString());
                    newsData.put("assetId", news.getAsset() != null ? news.getAsset().getId() : null);
                    newsData.put("sector", news.getAsset() != null ? news.getAsset().getSector() : null);

                    messagingTemplate.convertAndSend("/topic/news",
                            newsData); // Broadcast to global news topic
                }
                log.info("Broadcasted {} news items.", newsList.size());
            }
        } catch (Exception e) {
            log.error("Error in game loop: {}", e.getMessage(), e);
        }
    }

    /**
     * 모든 유저의 ROI를 계산하여 WebSocket으로 개별 전송
     */
    /**
     * Efficient Ranking Broadcast
     * - Sends only Top 30 to public channel (Lightweight)
     * - Clients calculate their own ROI using real-time asset prices
     */
    private void broadcastRankings() {
        try {
            // 1. Get Cached Rankings (Very fast)
            List<com.ragohaltte.backend.user.dto.RankingResponse> allRankings = rankingService.getAllRankings();

            // 2. Take Top 30
            List<com.ragohaltte.backend.user.dto.RankingResponse> topRankings = allRankings.stream()
                    .limit(30)
                    .collect(java.util.stream.Collectors.toList());

            // 3. Broadcast Single Message to All Users
            messagingTemplate.convertAndSend("/topic/rankings", topRankings);

            log.info("📊 Broadcasted Top {} Rankings (Total calculated: {})", topRankings.size(), allRankings.size());

        } catch (Exception e) {
            log.error("Failed to broadcast rankings: {}", e.getMessage());
        }
    }
    @Scheduled(fixedDelay = 10000) // Update rankings every 10 seconds
    public void updateRankings() {
        // if (!isRunning.get()) {
        //     return;
        // }
        try {
            rankingService.updateRankingzSet();
            broadcastPersonalUpdates(); // Broadcast to active users
        } catch (Exception e) {
            log.error("Failed to update rankings", e);
        }
    }

    /**
     * Broadcast Personal Info (Balance, ROI, Rank) to Active Users
     * Destination: /user/queue/info
     */
    private void broadcastPersonalUpdates() {
        Map<String, Long> activeUsers = activeUserManager.getConnectedUsers();
        if (activeUsers.isEmpty()) return;

        // Bulk fetch could be optimized, but for now loop is fine for < 100 users
        activeUsers.forEach((username, userId) -> {
            try {
                // 1. Get Rank & ROI from Redis (Fast)
                Integer rank = rankingService.getUserRank(userId);
                java.math.BigDecimal roi = rankingService.getUserROI(userId);

                // 2. Get Balance from DB (Necessary for accuracy)
                // If performance is an issue, consider caching balance in Redis too
                com.ragohaltte.backend.user.entity.User user = userRepository.findById(userId).orElse(null);
                if (user == null) return;

                Map<String, Object> userInfo = new HashMap<>();
                userInfo.put("userId", userId);
                userInfo.put("totalBalance", user.getTotalBalance());
                userInfo.put("roi", roi);
                userInfo.put("rank", rank);
                userInfo.put("canStream", user.getCanStream()); // [NEW] 실시간 권한 동기화
                userInfo.put("isStreaming", user.getIsStreaming());

                messagingTemplate.convertAndSendToUser(username, "/queue/info", userInfo);
            } catch (Exception e) {
                log.warn("Failed to send update to user {}", username);
            }
        });
        // log.info("Sent personal updates to {} active users.", activeUsers.size());
    }
}
