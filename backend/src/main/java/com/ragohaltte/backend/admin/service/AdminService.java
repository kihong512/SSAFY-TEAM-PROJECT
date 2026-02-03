package com.ragohaltte.backend.admin.service;

import com.ragohaltte.backend.common.scheduler.GameScheduler;
import com.ragohaltte.backend.holding.entity.Holding;
import com.ragohaltte.backend.holding.repository.HoldingRepository;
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
    private final HoldingRepository holdingRepository;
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
        return userRepository.findAll().stream()
                .map(this::buildUserResponseWithTotalAssets)
                .collect(Collectors.toList());
    }

    /**
     * 총자산 기준 UserResponse 생성
     */
    private UserResponse buildUserResponseWithTotalAssets(User user) {
        // 총자산 계산 (잔액 + 주식 평가액)
        BigDecimal totalAssets = calculateTotalAssets(user);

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
     * 총자산 계산 (현금 + 주식 평가액)
     */
    private BigDecimal calculateTotalAssets(User user) {
        BigDecimal cash = user.getTotalBalance();
        BigDecimal stockValue = calculateStockValue(user);
        return cash.add(stockValue);
    }

    /**
     * 보유 주식 평가액 계산
     */
    private BigDecimal calculateStockValue(User user) {
        List<Holding> holdings = holdingRepository.findByUser(user);
        LocalDate currentGameDate = gameScheduler.getCurrentGameDate();

        BigDecimal totalStockValue = BigDecimal.ZERO;
        for (Holding holding : holdings) {
            if (holding.getQuantity().compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal currentPrice = getCurrentPrice(holding.getAsset(), currentGameDate);
                totalStockValue = totalStockValue.add(
                        currentPrice.multiply(holding.getQuantity()));
            }
        }
        return totalStockValue;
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
