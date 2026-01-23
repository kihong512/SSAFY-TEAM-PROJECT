package com.ragohaltte.backend.lottery.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Builder
@Schema(description = "내 참가 내역 응답 (마이페이지용)")
public class LotteryMyParticipationsResponse {

    @Schema(description = "총 참가 횟수")
    private Integer totalParticipations;

    @Schema(description = "참가 내역 목록")
    private List<MyParticipation> participations;

    @Getter
    @Builder
    @Schema(description = "내 참가 정보")
    public static class MyParticipation {

        @Schema(description = "라운드 번호")
        private Integer roundNumber;

        @Schema(description = "제목 (예: 5회차 추첨)")
        private String title;

        @Schema(description = "구매한 티켓 수")
        private Integer ticketCount;

        @Schema(description = "참가일 (첫 구매 시간)")
        private LocalDateTime participatedAt;

        @Schema(description = "당첨 여부")
        private Boolean isWinner;

        @Schema(description = "라운드 상태 (ACTIVE, ENDED)")
        private String status;
    }
}
