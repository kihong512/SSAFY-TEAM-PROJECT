package com.ragohaltte.backend.lottery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "복권 대량/자동 구매 요청")
public class LotteryBulkBuyRequest {

    @Min(value = 1, message = "최소 1장 이상 구매해야 합니다.")
    @Max(value = 100, message = "한 번에 최대 100장까지 구매 가능합니다.")
    @Schema(description = "구매할 티켓 수량", example = "5")
    private int ticketCount;
}
