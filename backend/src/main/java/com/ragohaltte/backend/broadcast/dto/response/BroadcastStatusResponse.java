package com.ragohaltte.backend.broadcast.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BroadcastStatusResponse {
    @JsonProperty("isLive")
    private boolean isLive; // 방송 중 여부
    private String channelName; // 채널명
    private String title; // 방송 제목
    private Long startTime; // 방송 시작 시간
    private Integer viewerCount; // 현재 시청자 수
    private Integer peakViewers; // 최고 시청자 수
    private BigDecimal boostRate; // 부스트 배율
}