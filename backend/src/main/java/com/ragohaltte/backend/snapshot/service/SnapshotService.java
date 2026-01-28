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
    
    // 초기 자금 (ROI 계산용)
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
     * 게임 시간 기준
     */
    @Transactional
    public void createMonthlySnapshots(LocalDate gameDate) {
        log.info(">>>> Creating Monthly Snapshots for date: {}", gameDate);
        
        List<User> users = userRepository.findAll();
        List<UserSnapshot> snapshots = new ArrayList<>();
        
        // 자산 평가용 Map 생성 (User ID -> Total Assets)
        Map<Long, BigDecimal> userAssets = new HashMap<>();
        
        // 1. 모든 유저 자산 계산
        for (User user : users) {
             if (user.getIsDeleted()) continue;
             
             // 현금
             BigDecimal cash = user.getTotalBalance();
             
             // 주식 평가액
             BigDecimal stockValue = BigDecimal.ZERO;
             List<Holding> holdings = holdingRepository.findByUser(user);
             
             for (Holding holding : holdings) {
                 if (holding.getQuantity().compareTo(BigDecimal.ZERO) > 0) {
                     BigDecimal currentPrice = getCurrentPrice(holding.getAsset(), gameDate);
                     stockValue = stockValue.add(currentPrice.multiply(holding.getQuantity()));
                 }
             }
             
             BigDecimal totalAssets = cash.add(stockValue);
             userAssets.put(user.getId(), totalAssets);
        }
        
        // 2. 랭킹 산정 (자산 내림차순)
        List<Map.Entry<Long, BigDecimal>> sortedAssets = new ArrayList<>(userAssets.entrySet());
        sortedAssets.sort((e1, e2) -> e2.getValue().compareTo(e1.getValue()));
        
        // 3. 스냅샷 엔티티 생성
        int rank = 1;
        for (Map.Entry<Long, BigDecimal> entry : sortedAssets) {
            User user = userRepository.findById(entry.getKey()).orElse(null);
            if (user == null) continue;
            
            BigDecimal totalAssets = entry.getValue();
            BigDecimal cash = user.getTotalBalance();
            BigDecimal stockValue = totalAssets.subtract(cash);
            
            // ROI 계산
            BigDecimal profit = totalAssets.subtract(INITIAL_BALANCE);
            BigDecimal roi = BigDecimal.ZERO;
            if (INITIAL_BALANCE.compareTo(BigDecimal.ZERO) > 0) {
                roi = profit.divide(INITIAL_BALANCE, 4, RoundingMode.HALF_UP).multiply(new BigDecimal("100"));
            }
            
            
            // UserSnapshot 생성
            UserSnapshot snapshot = UserSnapshot.builder()
                    .user(user)
                    .monthCount(gameDate) // 매월 1일이 들어옴
                    .cashBalance(cash)
                    .stockValue(stockValue)
                    .totalAssets(totalAssets)
                    .monthlyProfitRate(roi)
                    .rank(rank++)
                    .build();
            
            snapshots.add(snapshot);
        }
        
        // 4. Batch Save
        snapshotRepository.saveAll(snapshots);
        log.info(">>>> Successfully created {} monthly snapshots.", snapshots.size());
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
}
