package com.ragohaltte.backend.lottery.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Builder
@Schema(description = "현재 라운드 참가자 목록 응답")
public class LotteryParticipantsResponse {

    @Schema(description = "현재 라운드 번호")
    private Integer currentRoundNumber;

    @Schema(description = "총 참가자 수")
    private Integer totalParticipants;

    @Schema(description = "참가자 목록")
    private List<Participant> participants;

    @Getter
    @Builder
    @Schema(description = "참가자 정보")
    public static class Participant {

        @Schema(description = "사용자 ID")
        private Long userId;

        @Schema(description = "닉네임")
        private String nickname;

        @Schema(description = "구매한 티켓 수")
        private Integer ticketCount;

        @Schema(description = "ROI (%)")
        private BigDecimal roi;

        @Schema(description = "첫 구매 시간")
        private LocalDateTime participatedAt;

        @Schema(description = "당첨 여부")
        private Boolean isWinner;
    }
}
