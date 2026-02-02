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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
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
    private final JdbcTemplate jdbcTemplate;  // For high-performance batch insert
    
    // [Deprecated] 초기 자금 - 유저별 initialBalance 사용으로 변경됨 (Fallback용으로만 유지)
    private static final BigDecimal INITIAL_BALANCE = new BigDecimal("10000000");
    private static final int BATCH_SIZE = 1000;  // JDBC 배치 INSERT 크기
    private static final int CHUNK_SIZE = 10000; // 유저 청크 처리 크기 (메모리 최적화)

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
                // Native SQL for bulk delete (much faster than JPA)
                int deleted = jdbcTemplate.update("DELETE FROM user_snapshots WHERE month_count = ?", gameDate);
                log.info("🗑️ Deleted {} old snapshots via bulk SQL", deleted);
            }
            
            // 오래된 스냅샷 자동 정리 (분기마다 1번, 1/4/7/10월에만 실행)
            if (gameDate.getMonthValue() % 3 == 1) {
                cleanupOldSnapshots(gameDate);
            }
            
            // 1. Fetch Prices for All Assets (Small dataset, load once)
            List<Asset> allAssets = assetRepository.findAll();
            Map<Long, BigDecimal> priceMap = new HashMap<>();
            for (Asset asset : allAssets) {
                priceMap.put(asset.getId(), getCurrentPrice(asset, gameDate));
            }
            log.info("💰 Loaded prices for {} assets", priceMap.size());
            
            // 2. Count Total Users for Chunk Processing
            long totalUsers = userRepository.count();
            int totalPages = (int) ((totalUsers + CHUNK_SIZE - 1) / CHUNK_SIZE);
            log.info("📊 Processing {} users in {} chunks of {}", totalUsers, totalPages, CHUNK_SIZE);
            
            // 3. Process Users in Chunks (Memory Optimization)
            List<Map.Entry<User, BigDecimal>> userTotalAssetsList = new ArrayList<>();
            int deletedUsers = 0;
            
            for (int page = 0; page < totalPages; page++) {
                org.springframework.data.domain.Pageable pageable = 
                    org.springframework.data.domain.PageRequest.of(page, CHUNK_SIZE);
                
                // Fetch user chunk
                List<User> userChunk = userRepository.findAll(pageable).getContent();
                
                // Fetch holdings for this chunk only
                List<Long> userIds = userChunk.stream()
                    .map(User::getId)
                    .collect(Collectors.toList());
                List<Holding> chunkHoldings = holdingRepository.findByUserIdIn(userIds);
                
                // Group holdings by user ID
                Map<Long, List<Holding>> holdingsByUser = chunkHoldings.stream()
                    .collect(Collectors.groupingBy(h -> h.getUser().getId()));
                
                // Calculate assets for each user in chunk
                for (User user : userChunk) {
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
                
                log.debug("✅ Processed chunk {}/{} ({} users)", page + 1, totalPages, userChunk.size());
            }
            
            log.info("✅ Calculated assets for {} active users (skipped {} deleted)", 
                    userTotalAssetsList.size(), deletedUsers);
            
            // 4. Ranking Sort (Descending by Total Assets)
            userTotalAssetsList.sort((e1, e2) -> e2.getValue().compareTo(e1.getValue()));
            
            // 5. Build Entities
            List<UserSnapshot> snapshots = new ArrayList<>();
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
            
            // 6. High-Performance Batch Insert using JDBC
            long insertStart = System.currentTimeMillis();
            batchInsertSnapshots(snapshots, gameDate);
            long insertEnd = System.currentTimeMillis();
            
            long end = System.currentTimeMillis();
            log.info("✅✅✅ [Async] Successfully created {} monthly snapshots in {} ms (insert: {} ms).", 
                    snapshots.size(), (end - start), (insertEnd - insertStart));
            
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
     * JDBC Batch Insert for high performance (10-100x faster than JPA)
     * Handles large datasets (50,000+ users) efficiently
     */
    private void batchInsertSnapshots(List<UserSnapshot> snapshots, LocalDate gameDate) {
        if (snapshots.isEmpty()) {
            log.warn("No snapshots to insert");
            return;
        }
        
        String sql = "INSERT INTO user_snapshots " +
                "(cash_balance, stock_value, total_assets, monthly_profit_rate, ranking, " +
                "month_count, user_id, created_at, updated_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
        
        LocalDateTime now = LocalDateTime.now();
        int totalBatches = (snapshots.size() + BATCH_SIZE - 1) / BATCH_SIZE;
        
        log.info("📦 Inserting {} snapshots in {} batches of {}", 
                snapshots.size(), totalBatches, BATCH_SIZE);
        
        for (int i = 0; i < snapshots.size(); i += BATCH_SIZE) {
            int end = Math.min(i + BATCH_SIZE, snapshots.size());
            List<UserSnapshot> batch = snapshots.subList(i, end);
            
            jdbcTemplate.batchUpdate(sql, batch, BATCH_SIZE, (ps, snapshot) -> {
                ps.setBigDecimal(1, snapshot.getCashBalance());
                ps.setBigDecimal(2, snapshot.getStockValue());
                ps.setBigDecimal(3, snapshot.getTotalAssets());
                ps.setBigDecimal(4, snapshot.getMonthlyProfitRate());
                ps.setInt(5, snapshot.getRank());
                ps.setObject(6, snapshot.getMonthCount());
                ps.setLong(7, snapshot.getUser().getId());
                ps.setObject(8, now);
                ps.setObject(9, now);
            });
            
            log.debug("✅ Inserted batch {}/{} ({} records)", 
                    (i / BATCH_SIZE) + 1, totalBatches, batch.size());
        }
    }
    
    /**
     * 오래된 스냅샷 자동 정리 (분기마다 1번만 실행)
     * 24개월 이상 된 데이터를 삭제하여 DB 크기 및 쿼리 성능 유지
     * DB 부하 최소화: 인덱스 활용, 분기별 실행
     */
    private void cleanupOldSnapshots(LocalDate currentDate) {
        // 24개월 이전 데이터 삭제
        LocalDate cutoffDate = currentDate.minusMonths(24);
        
        int deleted = jdbcTemplate.update(
            "DELETE FROM user_snapshots WHERE month_count < ?", 
            cutoffDate
        );
        
        if (deleted > 0) {
            log.info("🧹 [Quarterly Cleanup] Deleted {} snapshots older than {} (cutoff: {})", 
                    deleted, "24 months", cutoffDate);
        } else {
            log.debug("🧹 [Quarterly Cleanup] No old snapshots to delete");
        }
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
