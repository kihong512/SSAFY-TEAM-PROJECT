package com.ragohaltte.backend.lottery.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Builder
@Schema(description = "내 당첨 내역 응답 (마이페이지용)")
public class LotteryMyWinsResponse {

    @Schema(description = "총 당첨 횟수")
    private Integer totalWins;

    @Schema(description = "총 당첨 금액")
    private BigDecimal totalPrizeAmount;

    @Schema(description = "당첨 내역 목록")
    private List<MyWin> wins;

    @Getter
    @Builder
    @Schema(description = "내 당첨 정보")
    public static class MyWin {

        @Schema(description = "라운드 번호")
        private Integer roundNumber;

        @Schema(description = "제목 (예: 5회차 추첨)")
        private String title;

        @Schema(description = "상금")
        private BigDecimal prize;

        @Schema(description = "당첨일")
        private LocalDateTime wonAt;

        @Schema(description = "순위 (항상 1등)")
        private Integer rank;

        @Schema(description = "당첨 티켓 번호")
        private Integer winningTicketNumber;
    }
}
