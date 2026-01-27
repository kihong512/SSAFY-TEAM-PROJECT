package com.ragohaltte.backend.broadcast.dto.request;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class StopBroadcastRequest {
    private Integer userId; // 방송자 ID
    private Long streamLogId; // 종료할 stream_logs.id
    private Integer totalViewers; // 총 시청자 수 (누적)
    private Integer peakViewers; // 최고 시청자 수
    private BigDecimal totalBoostEarned; // 총 부스트 수익 (선택)
}