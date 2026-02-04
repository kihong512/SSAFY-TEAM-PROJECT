package com.ragohaltte.backend.lottery.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "당첨금 수령 결과")
public class LotteryClaimResponse {

    @Schema(description = "수령 처리된 티켓 수", example = "2")
    private Integer claimedCount;

    @Schema(description = "총 수령 금액", example = "55000")
    private BigDecimal totalPrize;

    @Schema(description = "수령 후 총 자산", example = "150000")
    private BigDecimal currentBalance;
}

