package com.ragohaltte.backend.lottery.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Builder
@Schema(description = "최근 당첨자 목록 응답")
public class LotteryWinnersResponse {

    @Schema(description = "총 당첨 기록 수")
    private Integer totalWinners;

    @Schema(description = "당첨자 목록")
    private List<Winner> winners;

    @Getter
    @Builder
    @Schema(description = "당첨자 정보")
    public static class Winner {

        @Schema(description = "라운드 번호")
        private Integer roundNumber;

        @Schema(description = "사용자 ID")
        private Long userId;

        @Schema(description = "닉네임")
        private String nickname;

        @Schema(description = "당첨 티켓 번호")
        private Integer winningTicketNumber;

        @Schema(description = "상금")
        private BigDecimal prizeAmount;

        @Schema(description = "추첨 시간")
        private LocalDateTime drawTime;
    }
}
