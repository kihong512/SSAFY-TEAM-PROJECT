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
@Schema(description = "복권 구매 결과 응답")
public class LotteryBuyResponse {
    
    @Schema(description = "생성된 티켓 ID", example = "1052")
    private Long ticketId;

    @Schema(description = "사용자가 선택한 번호", example = "[3, 7, 12, 25, 30]")
    private List<Integer> userNumbers;

    @Schema(description = "시스템이 생성한 당첨 번호", example = "[3, 7, 10, 15, 29]")
    private List<Integer> winningNumbers;

    @Schema(description = "당첨 등수 (1=1등, 0=낙첨)", example = "4")
    private Integer rank;

    @Schema(description = "당첨 금액", example = "5000")
    private BigDecimal prizeAmount;

    @Schema(description = "티켓 구매 비용", example = "1000")
    private BigDecimal cost;

    @Schema(description = "구매 후 포인트 잔액", example = "95000")
    private BigDecimal balanceAfterPurchase;

    @Schema(description = "구매 시각", example = "2026-02-04T12:30:45")
    private LocalDateTime purchasedAt;
}

