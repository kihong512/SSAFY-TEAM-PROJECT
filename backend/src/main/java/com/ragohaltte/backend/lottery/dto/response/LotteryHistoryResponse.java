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
public class LotteryHistoryResponse {

    private Integer totalRounds;
    private List<LotteryHistory> history;

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class LotteryHistory {
        private Integer roundNumber;
        private Integer winningTicketNumber;
        private String winnerNickname;
        private Long winnerUserId;
        private BigDecimal prizeAmount;
        private BigDecimal burnAmount;
        private LocalDateTime drawTime;
        private Integer totalParticipants;
    }
}