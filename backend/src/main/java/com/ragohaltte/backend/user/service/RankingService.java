package com.ragohaltte.backend.user.service;

import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.common.scheduler.GameScheduler;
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
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
@lombok.extern.slf4j.Slf4j
public class RankingService {

    private static final BigDecimal INITIAL_BALANCE = new BigDecimal("10000000"); // 초기 자금 1천만원
    private static final String GAME_DATE_KEY = "GAME:CURRENT_DATE";
    private static final LocalDate START_DATE = LocalDate.of(2023, 1, 1);

    private final UserRepository userRepository;
    private final HoldingRepository holdingRepository;
    private final PriceHistoryRepository priceHistoryRepository;
    private final org.springframework.data.redis.core.RedisTemplate<String, Object> redisTemplate;

    @org.springframework.cache.annotation.Cacheable(value = "rankings", key = "'all'")
    public List<RankingResponse> getAllRankings() {
        long start = System.currentTimeMillis();
        log.info("Starting ranking calculation...");

        try {
            // 1. Fetch Basic Data
            List<User> users = userRepository.findAll();
            LocalDate currentGameDate = getCurrentGameDate();
            log.info("Fetched {} users, Current Game Date: {}", users.size(), currentGameDate);

            // 2. Fetch All Holdings & Group by UserId
            List<Holding> allHoldings = holdingRepository.findAll();
            java.util.Map<Long, List<Holding>> holdingsMap = allHoldings.stream()
                    .collect(Collectors.groupingBy(h -> h.getUser().getId()));
            log.info("Fetched {} holdings", allHoldings.size());

            // 3. Fetch All Prices for Current Date & Map by AssetId
            LocalDate effectiveDate = priceHistoryRepository.findLatestMarketDateBefore(currentGameDate);
            if (effectiveDate == null) {
                effectiveDate = currentGameDate; // Fallback to current date if no history exists at all
            }
            log.info("Using Effective Market Date: {} for ranking calculation", effectiveDate);

            List<PriceHistory> distinctPrices = priceHistoryRepository.findAllByMarketDate(effectiveDate);
            java.util.Map<Long, BigDecimal> priceMap = distinctPrices.stream()
                    .collect(Collectors.toMap(
                            p -> p.getAsset().getId(),
                            PriceHistory::getPrice,
                            (existing, replacement) -> existing));
            log.info("Fetched {} prices for date {}", distinctPrices.size(), effectiveDate);

            // ROI 계산 및 정렬
            // ROI 계산 및 정렬 (Pre-calculation Optimization)
            final LocalDate verificationDate = effectiveDate;

            // 1. Calculate Assets & ROI for all users FIRST (O(N))
            List<RankingResponse> unsortedRankings = users.stream()
                    .filter(user -> !Boolean.TRUE.equals(user.getIsDeleted()))
                    .filter(user -> {
                        if (user.getRole() == UserRole.ADMIN) {
                            log.info(">>>> Filtered out ADMIN user from ranking: {}", user.getNickname());
                            return false;
                        }
                        return true;
                    })
                    .map(user -> {
                        BigDecimal totalAssets = calculateTotalAssetsRefined(user, holdingsMap, priceMap,
                                verificationDate);
                        BigDecimal roi = calculateROI(totalAssets);

                        return RankingResponse.builder()
                                .nickname(user.getNickname())
                                .roi(roi)
                                .totalBalance(totalAssets)
                                .isLive(user.getIsStreaming() != null && user.getIsStreaming())
                                .build();
                    })
                    .collect(Collectors.toList());

            // 2. Sort in Memory (O(N log N))
            unsortedRankings.sort((r1, r2) -> r2.getRoi().compareTo(r1.getRoi()));

            // 3. Assign Ranks (O(N))
            AtomicInteger rank = new AtomicInteger(1);
            unsortedRankings.forEach(r -> r.setRank(rank.getAndIncrement()));

            long end = System.currentTimeMillis();
            log.info("Ranking calculation completed in {} ms", (end - start));
            return unsortedRankings;

        } catch (Exception e) {
            log.error("Error calculating rankings", e);
            throw e;
        }
    }

    /**
     * ROI(수익률) 계산 ROI = ((현재 자산 - 초기 자금) / 초기 자금) * 100
     */
    private BigDecimal calculateROI(BigDecimal currentBalance) {
        if (currentBalance == null || INITIAL_BALANCE.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }

        BigDecimal profit = currentBalance.subtract(INITIAL_BALANCE);
        BigDecimal roi = profit.divide(INITIAL_BALANCE, 4, RoundingMode.HALF_UP)
                .multiply(new BigDecimal("100"));

        return roi.setScale(1, RoundingMode.HALF_UP);
    }

    /**
     * 전체 유저의 방송 권한 업데이트 (Scheduled)
     * - ROI 상위 3명: canStream = true
     * - 그 외: canStream = false
     */
    /**
     * 전체 유저의 방송 권한 업데이트 (Scheduled)
     * - ROI 상위 3명: canStream = true
     * - 그 외: canStream = false
     */
    @Transactional
    public void updateUserStreamingPermissions() {
        log.info("Starting streaming permission update...");
        try {
            // 1. Data Preparation (Same as getAllRankings)
            List<User> users = userRepository.findAll();
            LocalDate currentGameDate = getCurrentGameDate();

            List<Holding> allHoldings = holdingRepository.findAll();
            java.util.Map<Long, List<Holding>> holdingsMap = allHoldings.stream()
                    .collect(Collectors.groupingBy(h -> h.getUser().getId()));

            LocalDate foundDate = priceHistoryRepository.findLatestMarketDateBefore(currentGameDate);
            if (foundDate == null)
                foundDate = currentGameDate;
            final LocalDate effectiveDate = foundDate;

            List<PriceHistory> distinctPrices = priceHistoryRepository.findAllByMarketDate(effectiveDate);
            java.util.Map<Long, BigDecimal> priceMap = distinctPrices.stream()
                    .collect(Collectors.toMap(
                            p -> p.getAsset().getId(),
                            PriceHistory::getPrice,
                            (p1, p2) -> p1 // Duplicate handler
                    ));

            // 2. Sort by Total Asset ROI
            List<User> sortedUsers = users.stream()
                    .filter(user -> !Boolean.TRUE.equals(user.getIsDeleted()))
                    .sorted((u1, u2) -> {
                        BigDecimal assets1 = calculateTotalAssetsRefined(u1, holdingsMap, priceMap, effectiveDate);
                        BigDecimal assets2 = calculateTotalAssetsRefined(u2, holdingsMap, priceMap, effectiveDate);

                        BigDecimal roi1 = calculateROI(assets1);
                        BigDecimal roi2 = calculateROI(assets2);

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
            log.info("Updated streaming permissions for {} users.", sortedUsers.size());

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
        BigDecimal cash = user.getTotalBalance();

        List<Holding> userHoldings = holdingsMap.get(user.getId());
        BigDecimal stockValue = BigDecimal.ZERO;

        if (userHoldings != null) {
            for (Holding holding : userHoldings) {
                if (holding.getQuantity().compareTo(BigDecimal.ZERO) > 0) {
                    BigDecimal price = priceMap.get(holding.getAsset().getId());

                    // Fallback if price is missing in bulk fetch (rare, e.g., halted stock or data
                    // gap)
                    if (price == null) {
                        price = getCurrentPrice(holding.getAsset(), currentDate);
                    }

                    stockValue = stockValue.add(price.multiply(holding.getQuantity()));
                }
            }
        }

        return cash.add(stockValue);
    }

    /**
     * 특정 날짜의 주식 가격 조회 (없으면 직전 가격)
     */
    private BigDecimal getCurrentPrice(Asset asset, LocalDate date) {
        return priceHistoryRepository.findByAssetAndMarketDate(asset, date)
                .map(PriceHistory::getPrice)
                .orElseGet(() -> {
                    List<PriceHistory> latest = priceHistoryRepository
                            .findLatestByAssetBeforeDate(asset, date,
                                    org.springframework.data.domain.PageRequest.of(0, 1));
                    return latest.isEmpty() ? BigDecimal.ZERO : latest.get(0).getPrice();
                });
    }

    /**
     * 현재 게임 날짜 조회 (Redis)
     */
    private LocalDate getCurrentGameDate() {
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        String dateStr = dateObj != null ? dateObj.toString() : START_DATE.toString();
        return LocalDate.parse(dateStr);
    }
}
