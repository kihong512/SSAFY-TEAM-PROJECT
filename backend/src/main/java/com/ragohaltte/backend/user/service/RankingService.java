package com.ragohaltte.backend.user.service;

import com.ragohaltte.backend.user.dto.RankingResponse;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RankingService {

    private final UserRepository userRepository;
    private static final BigDecimal INITIAL_BALANCE = new BigDecimal("10000000"); // 초기 자금 1천만원

    public List<RankingResponse> getAllRankings() {
        List<User> users = userRepository.findAll();

        // ROI 계산 및 정렬
        AtomicInteger rank = new AtomicInteger(1);

        return users.stream()
                .filter(user -> !user.getIsDeleted()) // 삭제되지 않은 사용자만
                .sorted((u1, u2) -> {
                    // ROI 기준 내림차순 정렬
                    BigDecimal roi1 = calculateROI(u1.getTotalBalance());
                    BigDecimal roi2 = calculateROI(u2.getTotalBalance());
                    return roi2.compareTo(roi1);
                })
                .map(user -> RankingResponse.builder()
                        .rank(rank.getAndIncrement())
                        .nickname(user.getNickname())
                        .roi(calculateROI(user.getTotalBalance()))
                        .totalBalance(user.getTotalBalance())
                        .isLive(user.getIsStreaming() != null && user.getIsStreaming())
                        .build())
                .collect(Collectors.toList());
    }

    /**
     * ROI(수익률) 계산
     * ROI = ((현재 잔액 - 초기 자금) / 초기 자금) * 100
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
}
