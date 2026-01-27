package com.ragohaltte.backend.user.service;

import com.ragohaltte.backend.common.security.CustomUserDetails;
import com.ragohaltte.backend.common.security.JwtTokenProvider;
import com.ragohaltte.backend.user.dto.UserResponse;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final JwtTokenProvider jwtTokenProvider;

    private static final BigDecimal INITIAL_BALANCE = new BigDecimal("10000000"); // 초기 자금 1천만원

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
        user.updateBalance(amount);
        return UserResponse.from(user);
    }

    @Transactional
    public void deleteUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        user.ban(); // Soft delete
    }

    @Transactional
    public UserResponse guestLogin() {
        // 1. Generate new Guest ID
        String guestId = UUID.randomUUID().toString();

        // 2. Create Guest User
        // Nickname format: Guest_ShortUuid
        String nickname = "Guest_" + guestId.substring(0, 8);

        User guestUser = User.builder()
                .guestIdentifier(guestId)
                .nickname(nickname)
                .build();

        userRepository.save(guestUser);

        // 3. Generate Token
        String token = jwtTokenProvider.createGuestToken(guestId);

        return buildUserResponse(guestUser, token);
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

        // ROI 10% = 잔액 1,000,000원 (초기 자금의 10%)
        BigDecimal adjustment = INITIAL_BALANCE.multiply(new BigDecimal(percentage)).divide(new BigDecimal("100"));
        BigDecimal newBalance = user.getTotalBalance().add(adjustment);

        // 잔액 업데이트
        user.updateBalance(newBalance);
        userRepository.save(user);

        log.warn("⚠️ [테스트용 API 사용] 사용자 {}의 ROI를 {}% 조정: {} -> {}",
                user.getNickname(), percentage, user.getTotalBalance(), newBalance);

        return buildUserResponse(user, null);
    }

    private UserResponse buildUserResponse(User user, String token) {
        BigDecimal roi = calculateROI(user.getTotalBalance());
        long rank = userRepository.countByTotalBalanceGreaterThanAndIsDeletedFalse(user.getTotalBalance()) + 1;

        UserResponse response = UserResponse.builder()
                .id(user.getId())
                .nickname(user.getNickname())
                .role(user.getRole())
                .totalBalance(user.getTotalBalance())
                .roi(roi)
                .rank((int) rank)
                .isStreaming(user.getIsStreaming())
                .token(token)
                .build();
        
        log.info("🔍 UserResponse built for {}: ROI={}, Rank={}, Balance={}", 
                user.getNickname(), response.getRoi(), response.getRank(), response.getTotalBalance());
        return response;
    }

    private BigDecimal calculateROI(BigDecimal currentBalance) {
        if (currentBalance == null || INITIAL_BALANCE.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }
        BigDecimal profit = currentBalance.subtract(INITIAL_BALANCE);
        return profit.divide(INITIAL_BALANCE, 4, RoundingMode.HALF_UP)
                .multiply(new BigDecimal("100"))
                .setScale(1, RoundingMode.HALF_UP);
    }

    /**
     * 프로필 업데이트 (닉네임, 비밀번호 변경)
     */
    @Transactional
    public UserResponse updateProfile(CustomUserDetails userDetails, String nickname, String currentPassword, String newPassword) {
        User user = userDetails.getUser();

        // 1. 닉네임 변경
        if (nickname != null && !nickname.trim().isEmpty()) {
            user.updateNickname(nickname.trim());
        }

        // 2. 비밀번호 변경 (로그인 계정만 가능)
        if (newPassword != null && !newPassword.trim().isEmpty()) {
            if (user.getRole() == com.ragohaltte.backend.user.enums.UserRole.GUEST) {
                throw new IllegalArgumentException("게스트 계정은 비밀번호를 변경할 수 없습니다");
            }
            
            // 현재 비밀번호 확인 필요 시 추가 (Spring Security PasswordEncoder 사용)
            // if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            //     throw new IllegalArgumentException("현재 비밀번호가 일치하지 않습니다");
            // }
            
            user.updatePassword(newPassword);
        }

        userRepository.save(user);
        return buildUserResponse(user, null);
    }
}

