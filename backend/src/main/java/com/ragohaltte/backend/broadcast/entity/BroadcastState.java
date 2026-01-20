package com.ragohaltte.backend.broadcast.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.math.BigDecimal;

@Getter
@Builder(toBuilder = true) // Redis 업데이트 위해 toBuilder 필요
@NoArgsConstructor
@AllArgsConstructor
public class BroadcastState implements Serializable {
    // 방송자 정보
    private Integer userId;
    private String nickname;

    // Agora 정보
    private String channelName; // Agora 채널명
    private String streamKey; // 스트림 키

    // 방송 상태
    private String status; // "LIVE" 또는 "OFFLINE"
    private Long streamLogId; // DB의 StreamLog id
    private Long startTime; // 방송 시작 시간 (timestamp)
    private String title; // 방송 제목
    private Long lastHeartbeatTime; // 마지막 heartbeat 시간 (timestamp)

    // 실시간 통계
    private Integer viewerCount; // 현재 시청자 수
    private Integer peakViewers; // 최고 시청자 수
    private BigDecimal boostRate; // 부스트 배율
}