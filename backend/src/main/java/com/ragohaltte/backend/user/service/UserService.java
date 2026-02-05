package com.ragohaltte.backend.user.service;

import com.ragohaltte.backend.common.scheduler.GameScheduler;
import com.ragohaltte.backend.common.security.CustomUserDetails;
import com.ragohaltte.backend.common.security.JwtTokenProvider;
import com.ragohaltte.backend.holding.entity.Holding;
import com.ragohaltte.backend.holding.repository.HoldingRepository;
import com.ragohaltte.backend.price.entity.PriceHistory;
import com.ragohaltte.backend.price.repository.PriceHistoryRepository;
import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.user.dto.UserResponse;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final JwtTokenProvider jwtTokenProvider;
    private final HoldingRepository holdingRepository;
    private final PriceHistoryRepository priceHistoryRepository;
    private final com.ragohaltte.backend.common.service.GameStateService gameStateService;
    private final RankingService rankingService;
    private final GameScheduler gameScheduler;
    private final PasswordEncoder passwordEncoder;

    // Manual constructor to apply @Lazy
    public UserService(
            UserRepository userRepository,
            JwtTokenProvider jwtTokenProvider,
            HoldingRepository holdingRepository,
            PriceHistoryRepository priceHistoryRepository,
            com.ragohaltte.backend.common.service.GameStateService gameStateService,
            RankingService rankingService,
            @Lazy GameScheduler gameScheduler,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.jwtTokenProvider = jwtTokenProvider;
        this.holdingRepository = holdingRepository;
        this.priceHistoryRepository = priceHistoryRepository;
        this.gameStateService = gameStateService;
        this.rankingService = rankingService;
        this.gameScheduler = gameScheduler;
        this.passwordEncoder = passwordEncoder;
    }

    public java.util.List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .filter(user -> !Boolean.TRUE.equals(user.getIsDeleted())) // Filter out deleted users
                .map(UserResponse::from)
                .collect(java.util.stream.Collectors.toList());
    }

    @Transactional
    public UserResponse adminUpdateBalance(Long userId, BigDecimal amount) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        user.addBalance(amount); // 변경: updateBalance → addBalance
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse adminDepositCash(Long userId, BigDecimal amount) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        user.depositCash(amount); // 현금만 추가
        return UserResponse.from(user);
    }

    @Transactional
    public void deleteUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        user.ban(); // Soft delete
    }

    @Transactional
    public void withdraw(User user) {
        // Safe Delete: Fetch fresh entity to ensure it's managed and exists
        User targetUser = userRepository.findById(user.getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        // Hard Delete
        userRepository.delete(targetUser);
        log.info("User {} (ID: {}) has withdrawn and data has been permanently deleted.", targetUser.getNickname(),
                targetUser.getId());
    }

    @Transactional
    public UserResponse guestLogin() {
        // 1. Generate new Guest ID
        String guestId = UUID.randomUUID().toString();

        // 2. Create Guest User
        // Nickname format: Random Adjective + Noun + Number
        String nickname = com.ragohaltte.backend.common.util.RandomNicknameUtils.generate();
        java.math.BigDecimal initialCapital = gameStateService.getInitialCapital();

        log.info("🎮 게스트 생성 - 초기 자금: {}", initialCapital);

        User guestUser = User.builder()
                .guestIdentifier(guestId)
                .nickname(nickname)
                .initialBalance(initialCapital)
                .build();

        userRepository.save(guestUser);

        log.info("✅ 게스트 저장 완료 - ID: {}, initialBalance: {}, totalBalance: {}",
                guestUser.getId(), guestUser.getInitialBalance(), guestUser.getTotalBalance());

        // 3. Generate Token
        String token = jwtTokenProvider.createGuestToken(guestId);

        // [Performance Fix] Skip rank calculation for new guests.
        // buildUserResponse triggers a full table count query which causes massive lag
        // during high traffic.
        // For a new guest, rank is irrelevant for the initial handshake.
        UserResponse response = UserResponse.builder()
                .id(guestUser.getId())
                .nickname(guestUser.getNickname())
                .role(com.ragohaltte.backend.user.enums.UserRole.GUEST)
                .totalBalance(guestUser.getTotalBalance())
                .initialBalance(guestUser.getInitialBalance()) // 유저별 초기 자금 전달
                .roi(BigDecimal.ZERO)
                .rank(0) // Default rank for new guest (optimization)
                .isStreaming(false)
                .emailVerified(false)
                .canStream(guestUser.getCanStream())
                .token(token)
                .build();

        log.info("📤 응답 생성 - initialBalance: {}", response.getInitialBalance());

        return response;
    }

    /**
     * 랜덤 닉네임 생성 (API용)
     */
    public String generateRandomNickname() {
        return com.ragohaltte.backend.common.util.RandomNicknameUtils.generate();
    }

    public UserResponse getMyInfo(CustomUserDetails userDetails) {
        // Fetch fresh user data from DB to ensure real-time balance/rank updates
        User user = userRepository.findById(userDetails.getUser().getId())
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return buildUserResponse(user, null);
    }

    // ⚠️ TODO: 배포 전 반드시 삭제 필요 - 테스트용 메서드
    @Transactional
    public UserResponse adjustROI(CustomUserDetails userDetails, int percentage) {
        User user = userDetails.getUser();
        BigDecimal initialBalance = user.getInitialBalance();

        // ROI 10% = 잔액 1,000,000원 (초기 자금의 10%)
        BigDecimal adjustment = initialBalance.multiply(new BigDecimal(percentage)).divide(new BigDecimal("100"));
        BigDecimal newBalance = user.getTotalBalance().add(adjustment);

        // 잔액 업데이트
        user.updateBalance(newBalance);
        userRepository.save(user);

        log.warn("⚠️ [테스트용 API 사용] 사용자 {}의 ROI를 {}% 조정: {} -> {}",
                user.getNickname(), percentage, user.getTotalBalance(), newBalance);

        return buildUserResponse(user, null);
    }

    public UserResponse buildUserResponse(User user, String token) {
        BigDecimal totalAssets = calculateTotalAssets(user);
        BigDecimal roi = calculateROI(user, totalAssets);
        // [Optimized] Use Redis ZSet for rank lookup instead of slow DB count
        long rank = rankingService.getUserRank(user.getId());

        UserResponse response = UserResponse.builder()
                .id(user.getId())
                .nickname(user.getNickname())
                .role(user.getRole())
                .totalBalance(user.getTotalBalance())
                .initialBalance(user.getInitialBalance()) // 유저별 초기 자금 전달
                .roi(roi)
                .rank((int) rank)
                .emailVerified(user.getEmailVerified())
                .canStream(user.getCanStream())
                .isStreaming(user.getIsStreaming())
                .token(token)
                .build();

        log.debug("🔍 UserResponse built for {}: ROI={}, Rank={}, TotalAssets={}",
                user.getNickname(), response.getRoi(), response.getRank(), totalAssets);
        return response;
    }

    private BigDecimal calculateROI(User user, BigDecimal currentBalance) {
        BigDecimal initialBalance = user.getInitialBalance();

        // [Fix] Fallback to global default if user's initial balance is missing (e.g.
        // legacy data)
        if (initialBalance == null || initialBalance.compareTo(BigDecimal.ZERO) == 0) {
            initialBalance = gameStateService.getInitialCapital();
        }

        // [Changed] 복권 당첨금 제외 (ROI 계산 정확도 향상)
        BigDecimal adjustedBalance = currentBalance.subtract(user.getLotteryWinnings());

        if (adjustedBalance == null || initialBalance.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }
        BigDecimal profit = adjustedBalance.subtract(initialBalance);
        return profit.divide(initialBalance, 4, RoundingMode.HALF_UP)
                .multiply(new BigDecimal("100"))
                .setScale(4, RoundingMode.HALF_UP); // [Changed] 1자리 → 4자리
    }

    /**
     * 프로필 업데이트 (닉네임, 비밀번호 변경)
     */
    @Transactional
    public UserResponse updateProfile(CustomUserDetails userDetails, String nickname, String currentPassword,
            String newPassword) {
        User user = userDetails.getUser();

        // 0. 게스트 계정은 회원정보 수정 불가 (닉네임, 비밀번호 등)
        if (user.getRole() == com.ragohaltte.backend.user.enums.UserRole.GUEST) {
            throw new IllegalArgumentException("게스트 계정은 회원정보를 수정할 수 없습니다");
        }

        // 1. 닉네임 변경
        if (nickname != null && !nickname.trim().isEmpty()) {
            user.updateNickname(nickname.trim());
        }

        // 2. 비밀번호 변경 (로그인 계정만 가능 - 이미 위에서 GUEST 체크 함)
        if (newPassword != null && !newPassword.trim().isEmpty()) {

            // 현재 비밀번호 확인 필요 시 추가 (Spring Security PasswordEncoder 사용)
            // if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            // throw new IllegalArgumentException("현재 비밀번호가 일치하지 않습니다");
            // }

            user.updatePassword(passwordEncoder.encode(newPassword));
        }

        userRepository.save(user);
        userRepository.save(user);
        return buildUserResponse(user, null);
    }

    /**
     * 비밀번호 확인
     */
    public boolean checkPassword(CustomUserDetails userDetails, String rawPassword) {
        User user = userDetails.getUser();
        return passwordEncoder.matches(rawPassword, user.getPassword());
    }

    /**
     * 총 자산 계산 (현금 + 주식 평가액, 복권 당첨금 제외)
     */
    private BigDecimal calculateTotalAssets(User user) {
        // [Changed] 복권 당첨금 제외
        BigDecimal cash = user.getTotalBalance().subtract(user.getLotteryWinnings());
        BigDecimal stockValue = calculateStockValue(user);
        return cash.add(stockValue);
    }

    /**
     * 주식 평가액 계산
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
}
