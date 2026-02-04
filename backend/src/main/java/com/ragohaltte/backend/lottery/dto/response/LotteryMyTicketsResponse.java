package com.ragohaltte.backend.lottery.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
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
@Schema(description = "내 복권 구매 내역 응답")
public class LotteryMyTicketsResponse {

    @Schema(description = "구매한 티켓 목록")
    private List<MyTicket> tickets;

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    @Schema(description = "개별 티켓 정보")
    public static class MyTicket {
        @Schema(description = "티켓 ID", example = "1052")
        private Long ticketId;

        @Schema(description = "내가 선택한 번호", example = "[1, 2, 3, 4, 5]")
        private List<Integer> userNumbers;

        @Schema(description = "당첨 번호", example = "[5, 12, 18, 22, 30]")
        private List<Integer> winningNumbers;

        @Schema(description = "등수 (0=낙첨)", example = "0")
        private Integer rank;

        @Schema(description = "당첨금", example = "0")
        private BigDecimal prizeAmount;

        @Schema(description = "수령 여부 (당첨 시 false면 미수령)", example = "true")
        private Boolean isClaimed;

        @Schema(description = "구매 일시")
        private LocalDateTime purchaseTime;
    }
}

