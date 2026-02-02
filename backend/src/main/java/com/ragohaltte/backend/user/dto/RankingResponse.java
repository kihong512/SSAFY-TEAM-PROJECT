package com.ragohaltte.backend.user.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RankingResponse {
    private Integer rank;
    private Long userId;
    private String nickname;
    private BigDecimal roi; // Return on Investment (수익률)
    private BigDecimal totalBalance;
    private Boolean isLive; // 현재 방송 중인지 여부
}
