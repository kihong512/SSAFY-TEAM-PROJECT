package com.ragohaltte.backend.lottery.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LotteryClaimResponse {

    private Integer claimedCount; // 수령한 당첨 횟수
    private BigDecimal totalClaimedAmount; // 총 수령 금액
    private BigDecimal newBalance; // 수령 후 잔액
}