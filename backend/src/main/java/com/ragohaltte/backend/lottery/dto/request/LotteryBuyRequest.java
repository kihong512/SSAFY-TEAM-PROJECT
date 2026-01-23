package com.ragohaltte.backend.lottery.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class LotteryBuyRequest {

    @NotNull(message = "구매 매수를 입력해주세요.")
    @Min(value = 1, message = "최소 1장 이상 구매해야 합니다.")
    @Max(value = 100, message = "최대 100장까지 구매 가능합니다.")
    private Integer ticketCount;
}