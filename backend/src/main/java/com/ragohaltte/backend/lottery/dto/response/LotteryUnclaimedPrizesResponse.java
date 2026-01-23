package com.ragohaltte.backend.lottery.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LotteryUnclaimedPrizesResponse {

    private Integer unclaimedCount; // 미수령 당첨 횟수
    private BigDecimal totalUnclaimedAmount; // 총 미수령 금액
    private List<UnclaimedPrize> prizes;

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UnclaimedPrize {
        private Integer roundNumber;
        private BigDecimal prizeAmount;
        private LocalDateTime drawTime;
        private Integer winningTicketNumber;
    }
}