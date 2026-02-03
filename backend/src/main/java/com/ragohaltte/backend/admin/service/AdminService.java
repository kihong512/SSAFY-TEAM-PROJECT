package com.ragohaltte.backend.admin.service;

import com.ragohaltte.backend.common.scheduler.GameScheduler;
import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.price.repository.PriceHistoryRepository;
import com.ragohaltte.backend.price.entity.PriceHistory;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import com.ragohaltte.backend.user.dto.UserResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final GameScheduler gameScheduler;
    private final UserRepository userRepository;
    private final PriceHistoryRepository priceHistoryRepository;

    // --- Game Control ---
    public void startGame() {
        gameScheduler.startGame();
    }

    public void stopGame() {
        gameScheduler.stopGame();
    }

    public void resumeGame() {
        gameScheduler.startGame(); // Using start as resume per logic
    }

    public Map<String, Object> getGameStatus() {
        return gameScheduler.getStatus();
    }

    public void setAutoStopDate(LocalDate date) {
        gameScheduler.setAutoStopDate(date);
    }

    public void setGameDate(LocalDate date) {
        gameScheduler.setGameDate(date);
    }

    // --- User Management ---
    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        // 1. Fetch Join으로 User + Holding + Asset 한 번에 로딩
        List<User> users = userRepository.findAllWithHoldingsAndAssets();

        // 2. 현재 게임 날짜
        LocalDate currentGameDate = gameScheduler.getCurrentGameDate();

        // 3. 모든 Asset의 PriceHistory를 한 번에 조회 (캐싱)
        List<Asset> allAssets = users.stream()
                .flatMap(u -> u.getHoldings().stream()) // Use already fetched holdings
                .map(h -> h.getAsset())
                .distinct()
                .toList();

        // Asset별 가격 캐싱
        Map<Long, BigDecimal> priceCache = new java.util.HashMap<>();
        for (Asset asset : allAssets) {
            BigDecimal price = getCurrentPrice(asset, currentGameDate);
            priceCache.put(asset.getId(), price);
        }

        // 4. UserResponse 생성 (캐시 사용)
        return users.stream()
                .map(user -> buildUserResponseWithCache(user, priceCache))
                .collect(Collectors.toList());
    }

    /**
     * 총자산 기준 UserResponse 생성 (PriceCache 사용)
     */
    private UserResponse buildUserResponseWithCache(User user, Map<Long, BigDecimal> priceCache) {
        // 총자산 계산 (캐시된 가격 사용)
        BigDecimal totalAssets = calculateTotalAssetsWithCache(user, priceCache);

        // ROI 계산: User 엔티티 메서드 재사용
        BigDecimal roi = user.calculateROI(totalAssets);

        return UserResponse.builder()
                .id(user.getId())
                .nickname(user.getNickname())
                .role(user.getRole())
                .totalBalance(totalAssets) // 총자산 표시
                .initialBalance(user.getInitialBalance())
                .roi(roi)
                .build();
    }

    /**
     * 총자산 계산 (캐시된 가격 사용)
     */
    private BigDecimal calculateTotalAssetsWithCache(User user, Map<Long, BigDecimal> priceCache) {
        BigDecimal cash = user.getTotalBalance();

        // 이미 Fetch Join으로 로딩된 holdings 사용
        BigDecimal stockValue = user.getHoldings().stream()
                .filter(h -> h.getQuantity().compareTo(BigDecimal.ZERO) > 0)
                .map(h -> {
                    BigDecimal price = priceCache.getOrDefault(h.getAsset().getId(), BigDecimal.ZERO);
                    return price.multiply(h.getQuantity());
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add);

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
                            .findLatestByAssetBeforeDate(asset, date, PageRequest.of(0, 1));
                    return latest.isEmpty() ? BigDecimal.ZERO : latest.get(0).getPrice();
                });
    }

    @Transactional(readOnly = true)
    public UserResponse getUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return UserResponse.from(user);
    }

    @Transactional
    public void banUser(Long userId) {
        softDeleteUser(userId);
    }

    @Transactional
    public void softDeleteUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        user.ban(); // isDeleted = true
    }

    @Transactional
    public void hardDeleteUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        userRepository.delete(user);
    }
}
