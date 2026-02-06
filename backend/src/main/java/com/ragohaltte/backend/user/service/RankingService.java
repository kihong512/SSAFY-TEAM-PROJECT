package com.ragohaltte.backend.user.service;

import com.ragohaltte.backend.holding.entity.Holding;
import com.ragohaltte.backend.holding.repository.HoldingRepository;
import com.ragohaltte.backend.price.entity.PriceHistory;
import com.ragohaltte.backend.price.repository.PriceHistoryRepository;
import com.ragohaltte.backend.user.dto.RankingResponse;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.enums.UserRole;
import com.ragohaltte.backend.user.repository.UserRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
@lombok.extern.slf4j.Slf4j
public class RankingService {

    private static final String GAME_DATE_KEY = "GAME:CURRENT_DATE";
    private static final String RANKING_KEY = "ranking:roi";
    private final UserRepository userRepository;
    private final HoldingRepository holdingRepository;
    private final PriceHistoryRepository priceHistoryRepository;
    private final org.springframework.data.redis.core.StringRedisTemplate stringRedisTemplate;
    /**
     * Scheduled Job: Calculate ROI for ALL Users & Update Redis ZSet
     */
    private final com.ragohaltte.backend.common.service.GameStateService gameStateService; // Injected
    private final com.ragohaltte.backend.asset.service.AssetService assetService; // Injected

    /**
     * Get Rankings from Redis ZSet (O(1) + O(K*DB_Fetch_By_ID)) Still very fast as
     * DB fetch is by
     * Primary Key (Clustered Index).
     */
    public List<RankingResponse> getAllRankings() {
        // 1. Fetch Top 100 from Redis ZSet
        java.util.Set<org.springframework.data.redis.core.ZSetOperations.TypedTuple<String>> topRankings = stringRedisTemplate
                .opsForZSet().reverseRangeWithScores(RANKING_KEY, 0, 99);

        if (topRankings == null || topRankings.isEmpty()) {
            return java.util.Collections.emptyList();
        }

        List<Long> userIds = topRankings.stream()
                .map(tuple -> {
                    String val = tuple.getValue();
                    try {
                        if (val != null && val.contains(":")) {
                            return Long.parseLong(val.split(":")[0]);
                        }
                        return Long.parseLong(val);
                    } catch (NumberFormatException e) {
                        log.warn("Invalid ranking member format in Redis: {}", val);
                        return null;
                    }
                })
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.toList());

        // 2. Bulk Fetch Users (1 Query)
        java.util.Map<Long, User> userMap = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, u -> u));

        List<RankingResponse> responses = new java.util.ArrayList<>();
        int rank = 1;

        for (org.springframework.data.redis.core.ZSetOperations.TypedTuple<String> tuple : topRankings) {
            String val = tuple.getValue();
            Long userId = null;
            try {
                if (val != null && val.contains(":")) {
                    userId = Long.parseLong(val.split(":")[0]);
                } else {
                    userId = Long.parseLong(val);
                }
            } catch (Exception e) {
                continue;
            }

            Double roi = tuple.getScore();
            User user = userMap.get(userId);

            if (user == null) {
                continue;
            }

            responses.add(RankingResponse.builder()
                    .rank(rank++)
                    .userId(userId)
                    .nickname(user.getNickname())
                    .roi(BigDecimal.valueOf(roi))
                    .totalBalance(user.getTotalBalance())
                    .isLive(user.getIsStreaming())
                    .build());
        }

        return responses;
    }

    /**
     * Get Specific User's Rank (O(1) from Redis)
     */
    public Integer getUserRank(Long userId) {
        Long rankIndex = stringRedisTemplate.opsForZSet()
                .reverseRank(RANKING_KEY, userId.toString());
        if (rankIndex == null) {
            return 0; // Not ranked
        }
        return rankIndex.intValue() + 1; // 0-based index to 1-based rank
    }

    /**
     * Get Specific User's ROI (O(1) from Redis)
     */
    public BigDecimal getUserROI(Long userId) {
        Double score = stringRedisTemplate.opsForZSet().score(RANKING_KEY, userId.toString());
        if (score == null) {
            return BigDecimal.ZERO;
        }
        return BigDecimal.valueOf(score);
    }

    // private static final BigDecimal INITIAL_BALANCE ... REMOVED

    // ... (getAllRankings, getUserRank, etc.)

    /**
     * Scheduled Job: Calculate ROI for ALL Users & Update Redis ZSet
     */
    @Transactional
    public void updateRankingzSet() {
        long start = System.currentTimeMillis();
        log.info("Starting Redis ZSet ranking update...");

        try {
            // 1. Fetch All Data
            List<User> users = userRepository.findAll();
            LocalDate currentGameDate = getCurrentGameDate();

            // [Fix] Fetch Global Default Initial Capital
            BigDecimal defaultInitialCapital = gameStateService.getInitialCapital();

            List<Holding> allHoldings = holdingRepository.findAll();
            java.util.Map<Long, List<Holding>> holdingsMap = allHoldings.stream()
                    .collect(Collectors.groupingBy(h -> h.getUser().getId()));

            LocalDate effectiveDate = priceHistoryRepository.findLatestMarketDateBefore(
                    currentGameDate);
            if (effectiveDate == null) {
                effectiveDate = currentGameDate;
            }

            List<PriceHistory> distinctPrices = priceHistoryRepository.findAllByMarketDate(
                    effectiveDate);
            java.util.Map<Long, BigDecimal> priceMap = distinctPrices.stream()
                    .collect(Collectors.toMap(p -> p.getAsset().getId(), PriceHistory::getPrice,
                            (a, b) -> a));

            // 2. Calculate ROI & Pipeline to Redis
            java.util.Set<org.springframework.data.redis.core.ZSetOperations.TypedTuple<String>> tuples = new java.util.HashSet<>();

            for (User user : users) {
                if (Boolean.TRUE.equals(user.getIsDeleted()) || user.getRole() == UserRole.ADMIN) {
                    continue;
                }

                BigDecimal totalAssets = calculateTotalAssetsRefined(user, holdingsMap, priceMap,
                        effectiveDate);
                // [Fix] Pass default capital
                BigDecimal roi = calculateROI(totalAssets, user.getInitialBalance(),
                        defaultInitialCapital);

                // Use UserId as Member (Simple String)
                String member = user.getId().toString();

                // Redis ZSet Score = ROI
                tuples.add(org.springframework.data.redis.core.ZSetOperations.TypedTuple.of(member,
                        roi.doubleValue()));
            }

            // 3. Clear & Replace ZSet
            stringRedisTemplate.delete(RANKING_KEY);
            if (!tuples.isEmpty()) {
                stringRedisTemplate.opsForZSet().add(RANKING_KEY, tuples);
            }

            long end = System.currentTimeMillis();
            log.info("Redis ZSet ranking update completed in {} ms. Users: {}", (end - start),
                    tuples.size());

        } catch (Exception e) {
            log.error("Error updating Redis ranking", e);
        }
    }

    /**
     * ROI(수익률) 계산 ROI = ((현재 자산 - 초기 자금) / 초기 자금) * 100
     *
     * @param currentBalance        현재 총 자산
     * @param userInitialBalance    유저별 초기 자금 (Nullable)
     * @param defaultInitialCapital 게임 기본 초기 자금 (Fallback)
     * @return ROI (소수점 4자리, 1원 차이도 랭킹에 반영)
     */
    private BigDecimal calculateROI(BigDecimal currentBalance, BigDecimal userInitialBalance,
            BigDecimal defaultInitialCapital) {
        // Fallback to default if user's initial balance is null
        BigDecimal initialBalance = (userInitialBalance != null) ? userInitialBalance : defaultInitialCapital;

        if (currentBalance == null || initialBalance == null
                || initialBalance.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }

        BigDecimal profit = currentBalance.subtract(initialBalance);
        BigDecimal roi = profit.divide(initialBalance, 4, RoundingMode.HALF_UP)
                .multiply(new BigDecimal("100"));

        // [Changed] 소수점 1자리 → 4자리로 증가하여 랭킹 정밀도 향상
        return roi.setScale(4, RoundingMode.HALF_UP);
    }

    @Transactional
    public void updateUserStreamingPermissions() {
        log.info("Starting streaming permission update...");
        try {
            // 1. Data Preparation
            List<User> users = userRepository.findAll();
            LocalDate currentGameDate = getCurrentGameDate();
            BigDecimal defaultInitialCapital = gameStateService.getInitialCapital(); // [Fix]

            List<Holding> allHoldings = holdingRepository.findAll();
            java.util.Map<Long, List<Holding>> holdingsMap = allHoldings.stream()
                    .collect(Collectors.groupingBy(h -> h.getUser().getId()));

            LocalDate foundDate = priceHistoryRepository.findLatestMarketDateBefore(
                    currentGameDate);
            if (foundDate == null) {
                foundDate = currentGameDate;
            }
            final LocalDate effectiveDate = foundDate;

            List<PriceHistory> distinctPrices = priceHistoryRepository.findAllByMarketDate(
                    effectiveDate);
            java.util.Map<Long, BigDecimal> priceMap = distinctPrices.stream()
                    .collect(Collectors.toMap(
                            p -> p.getAsset().getId(),
                            PriceHistory::getPrice,
                            (p1, p2) -> p1 // Duplicate handler
                    ));

            // 2. Sort by Total Asset ROI (Exclude ADMIN and Deleted Users)
            List<User> sortedUsers = users.stream()
                    .filter(user -> !Boolean.TRUE.equals(user.getIsDeleted()))
                    .filter(user -> user.getRole() != UserRole.ADMIN)
                    .sorted((u1, u2) -> {
                        BigDecimal assets1 = calculateTotalAssetsRefined(u1, holdingsMap, priceMap,
                                effectiveDate);
                        BigDecimal assets2 = calculateTotalAssetsRefined(u2, holdingsMap, priceMap,
                                effectiveDate);

                        BigDecimal roi1 = calculateROI(assets1, u1.getInitialBalance(),
                                defaultInitialCapital);
                        BigDecimal roi2 = calculateROI(assets2, u2.getInitialBalance(),
                                defaultInitialCapital);

                        return roi2.compareTo(roi1); // Descending
                    })
                    .collect(Collectors.toList());

            // 3. Grant Permissions (Top 3 Only)
            for (int i = 0; i < sortedUsers.size(); i++) {
                User user = sortedUsers.get(i);
                boolean canStream = (i < 3); // 0, 1, 2위만 true

                // Only update if changed (optimization)
                if (user.getCanStream() == null || user.getCanStream() != canStream) {
                    user.updateCanStream(canStream);
                }
            }
            log.info("Updated streaming permissions for {} users.",
                    sortedUsers.size()); // end of try

        } catch (Exception e) {
            log.error("Failed to update streaming permissions", e);
        }
    }

    /**
     * Optimized Total Asset Calculation
     */
    private BigDecimal calculateTotalAssetsRefined(User user,
            java.util.Map<Long, List<Holding>> holdingsMap,
            java.util.Map<Long, BigDecimal> priceMap,
            LocalDate currentDate) {
        // [Changed] 복권 당첨금 제외 (ROI 계산 정확도 향상)
        BigDecimal cash = user.getTotalBalance().subtract(user.getLotteryWinnings());

        List<Holding> userHoldings = holdingsMap.get(user.getId());
        BigDecimal stockValue = BigDecimal.ZERO;

        if (userHoldings != null) {
            for (Holding holding : userHoldings) {
                if (holding.getQuantity().compareTo(BigDecimal.ZERO) > 0) {
                    // [Fix] Use AssetService to get Real-Time Price (Redis > DB)
                    // ignoring priceMap for now to ensure accuracy, or use priceMap as fallback?
                    // Batch fetching via priceMap is faster for DB, but we usually need Redis
                    // price.
                    // Let's try Redis first.
                    BigDecimal price = assetService.getCurrentPriceValue(
                            holding.getAsset().getId());

                    stockValue = stockValue.add(price.multiply(holding.getQuantity()));
                }
            }
        }

        return cash.add(stockValue);
    }

    /**
     * 현재 게임 날짜 조회 (Redis)
     */
    private LocalDate getCurrentGameDate() {
        String dateStr = stringRedisTemplate.opsForValue().get(GAME_DATE_KEY);
        if (dateStr == null) {
            dateStr = gameStateService.getStartDate().toString();
        }
        // [Fix] Jackson serializer adds quotes to strings (e.g., "2023-01-01"), so we
        // must remove them.
        return LocalDate.parse(dateStr.replace("\"", ""));
    }
}
