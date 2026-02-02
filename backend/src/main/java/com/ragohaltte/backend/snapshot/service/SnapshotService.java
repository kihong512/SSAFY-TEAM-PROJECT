package com.ragohaltte.backend.snapshot.service;

import com.ragohaltte.backend.common.security.CustomUserDetails;
import com.ragohaltte.backend.snapshot.dto.SnapshotResponse;
import com.ragohaltte.backend.snapshot.entity.UserSnapshot;
import com.ragohaltte.backend.snapshot.repository.UserSnapshotRepository;
import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.asset.repository.AssetRepository;
import com.ragohaltte.backend.price.entity.PriceHistory;
import com.ragohaltte.backend.price.repository.PriceHistoryRepository;
import com.ragohaltte.backend.holding.entity.Holding;
import com.ragohaltte.backend.holding.repository.HoldingRepository;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
@Slf4j
public class SnapshotService {

    private final UserSnapshotRepository snapshotRepository;
    private final UserRepository userRepository;
    private final HoldingRepository holdingRepository;
    private final PriceHistoryRepository priceHistoryRepository;
    private final AssetRepository assetRepository;
    
    // [Deprecated] 초기 자금 - 유저별 initialBalance 사용으로 변경됨 (Fallback용으로만 유지)
    private static final BigDecimal INITIAL_BALANCE = new BigDecimal("10000000");

    public List<SnapshotResponse> getMySnapshots(CustomUserDetails userDetails) {
        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        List<UserSnapshot> snapshots = snapshotRepository.findTop12ByUserOrderByMonthCountDesc(user);
        
        // Reverse to get chronological order
        Collections.reverse(snapshots);

        return snapshots.stream()
                .map(snapshot -> new SnapshotResponse(
                        snapshot.getMonthCount().toString().substring(0, 7), // "2023-05"
                        snapshot.getCashBalance(),
                        snapshot.getStockValue(),
                        snapshot.getTotalAssets(),
                        snapshot.getMonthlyProfitRate(),
                        snapshot.getRank()
                ))
                .collect(Collectors.toList());
    }

    /**
     * 월간 스냅샷 생성 (매월 1일 실행)
     * 게임 시간 기준 - 비동기 실행으로 게임 루프 차단 방지
     */
    @org.springframework.scheduling.annotation.Async
    @Transactional
    public void createMonthlySnapshots(LocalDate gameDate) {
        log.info(">>>>>> [Async] Creating Monthly Snapshots for date: {}", gameDate);
        long start = System.currentTimeMillis();
        
        try {
            // 기존 스냅샷 삭제 후 재생성 (차트 연속성을 위해)
            long existingCount = snapshotRepository.countByMonthCount(gameDate);
            if (existingCount > 0) {
                log.info("📝 Found {} existing snapshots for {}. Deleting and recreating...", existingCount, gameDate);
                snapshotRepository.deleteByMonthCount(gameDate);
                log.info("🗑️ Deleted {} old snapshots", existingCount);
            }
            
            // 1. Bulk Fetch Data (Minimize DB I/O)
            List<User> users = userRepository.findAll();
            log.info("📊 Found {} total users", users.size());
            
            List<Holding> allHoldings = holdingRepository.findAll();
            log.info("💼 Found {} total holdings", allHoldings.size());
            
            // 2. Prepare Data Maps
            // Group holdings by User ID
            Map<Long, List<Holding>> holdingsByUser = allHoldings.stream()
                    .collect(Collectors.groupingBy(h -> h.getUser().getId()));
    
            // Fetch prices for all assets at once (Optimization)
            List<Asset> allAssets = assetRepository.findAll();
            Map<Long, BigDecimal> priceMap = new HashMap<>();
            
            for (Asset asset : allAssets) {
                priceMap.put(asset.getId(), getCurrentPrice(asset, gameDate));
            }
            log.info("💰 Loaded prices for {} assets", priceMap.size());
    
            List<UserSnapshot> snapshots = new ArrayList<>();
            int capacity = users.size();
            
            // 3. User Asset Calculation (In-Memory)
            // Store calculated assets for ranking
            List<Map.Entry<User, BigDecimal>> userTotalAssetsList = new ArrayList<>(capacity);
    
            int deletedUsers = 0;
            for (User user : users) {
                 if (Boolean.TRUE.equals(user.getIsDeleted())) {
                     deletedUsers++;
                     continue;
                 }
                 
                 BigDecimal cash = user.getTotalBalance();
                 BigDecimal stockValue = BigDecimal.ZERO;
                 
                 List<Holding> userHoldings = holdingsByUser.get(user.getId());
                 if (userHoldings != null) {
                     for (Holding holding : userHoldings) {
                         if (holding.getQuantity().compareTo(BigDecimal.ZERO) > 0) {
                             BigDecimal price = priceMap.getOrDefault(holding.getAsset().getId(), BigDecimal.ZERO);
                             stockValue = stockValue.add(price.multiply(holding.getQuantity()));
                         }
                     }
                 }
                 
                 BigDecimal totalAssets = cash.add(stockValue);
                 userTotalAssetsList.add(new AbstractMap.SimpleEntry<>(user, totalAssets));
            }
            
            log.info("✅ Calculated assets for {} active users (skipped {} deleted)", 
                    userTotalAssetsList.size(), deletedUsers);
            
            // 4. Ranking Sort (Descending by Total Assets)
            userTotalAssetsList.sort((e1, e2) -> e2.getValue().compareTo(e1.getValue()));
            
            // 5. Build Entities
            int rank = 1;
            for (Map.Entry<User, BigDecimal> entry : userTotalAssetsList) {
                User user = entry.getKey();
                BigDecimal totalAssets = entry.getValue();
                BigDecimal cash = user.getTotalBalance();
                BigDecimal stockValue = totalAssets.subtract(cash);
                
                // ROI Calculation - 유저별 초기 자금 사용
                BigDecimal userInitialBalance = user.getInitialBalance();
                // Fallback to default if null (migration support)
                if (userInitialBalance == null) {
                    userInitialBalance = INITIAL_BALANCE;
                    log.warn("⚠️ User {} has null initialBalance, using fallback: {}", 
                            user.getId(), INITIAL_BALANCE);
                }
                
                BigDecimal profit = totalAssets.subtract(userInitialBalance);
                BigDecimal roi = BigDecimal.ZERO;
                if (userInitialBalance.compareTo(BigDecimal.ZERO) > 0) {
                    // [Changed] 소수점 정밀도 4자리로 증가
                    roi = profit.divide(userInitialBalance, 4, RoundingMode.HALF_UP)
                            .multiply(new BigDecimal("100"))
                            .setScale(4, RoundingMode.HALF_UP);
                }
                
                snapshots.add(UserSnapshot.builder()
                        .user(user)
                        .monthCount(gameDate)
                        .cashBalance(cash)
                        .stockValue(stockValue)
                        .totalAssets(totalAssets)
                        .monthlyProfitRate(roi)
                        .rank(rank++)
                        .build());
            }
            
            // 6. Batch Save
            snapshotRepository.saveAll(snapshots);
            
            long end = System.currentTimeMillis();
            log.info("✅✅✅ [Async] Successfully created {} monthly snapshots in {} ms.", 
                    snapshots.size(), (end - start));
            
        } catch (Exception e) {
            log.error("❌❌❌ [Async] Failed to create monthly snapshots for {}: {}", 
                    gameDate, e.getMessage(), e);
            throw e; // Re-throw to ensure transaction rollback
        }
    }
    
    private BigDecimal getCurrentPrice(Asset asset, LocalDate date) {
        return priceHistoryRepository.findByAssetAndMarketDate(asset, date)
                .map(PriceHistory::getPrice)
                .orElseGet(() -> {
                    // 해당 날짜 가격 없으면 가장 최근 가격 조회
                   List<PriceHistory> latest = priceHistoryRepository.findLatestByAssetBeforeDate(
                           asset, date, org.springframework.data.domain.PageRequest.of(0, 1));
                   return latest.isEmpty() ? BigDecimal.ZERO : latest.get(0).getPrice();
                });
    }
    
    /**
     * 디버깅용: 스냅샷 통계 정보 조회
     */
    public Map<String, Object> getSnapshotStats() {
        List<UserSnapshot> allSnapshots = snapshotRepository.findAll();
        
        // 월별 그룹핑
        Map<LocalDate, Long> monthlyCount = allSnapshots.stream()
                .collect(Collectors.groupingBy(
                        UserSnapshot::getMonthCount,
                        Collectors.counting()
                ));
        
        // 최근 10개월 데이터
        List<Map<String, Object>> recentMonths = monthlyCount.entrySet().stream()
                .sorted((e1, e2) -> e2.getKey().compareTo(e1.getKey()))
                .limit(10)
                .map(entry -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("month", entry.getKey().toString());
                    m.put("userCount", entry.getValue());
                    return m;
                })
                .collect(Collectors.toList());
        
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalSnapshots", allSnapshots.size());
        stats.put("totalMonths", monthlyCount.size());
        stats.put("recentMonths", recentMonths);
        
        if (!allSnapshots.isEmpty()) {
            UserSnapshot latest = allSnapshots.stream()
                    .max(Comparator.comparing(UserSnapshot::getCreatedAt))
                    .orElse(null);
            if (latest != null) {
                stats.put("lastCreatedAt", latest.getCreatedAt());
                stats.put("lastMonth", latest.getMonthCount());
            }
        }
        
        return stats;
    }
}
