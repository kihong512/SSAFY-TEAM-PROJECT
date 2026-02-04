package com.ragohaltte.backend.lottery.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "복권 대량 구매 결과 응답")
public class LotteryBulkBuyResponse {

    @Schema(description = "구매한 티켓 수량", example = "5")
    private int ticketCount;

    @Schema(description = "총 구매 비용", example = "5000")
    private BigDecimal totalCost;

    @Schema(description = "구매 후 포인트 잔액", example = "95000")
    private BigDecimal balance;

    @Schema(description = "구매된 티켓 목록")
    private List<LotteryBuyResponse> purchasedTickets;
}
