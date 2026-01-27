package com.ragohaltte.backend.broadcast.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import java.math.BigDecimal;
import com.fasterxml.jackson.annotation.JsonProperty;

@Getter
@Builder
@AllArgsConstructor
public class BroadcastInfoResponse {
    @JsonProperty("isOwner") // ← 추가!
    private boolean isOwner;

    @JsonProperty("isLive") // ← 추가!
    private boolean isLive;

    private boolean canStream; // 방송 권한 여부 (users.can_stream)

    // Agora 정보
    private String appId; // Agora App ID
    private String channelName; // Agora 채널명
    private String token; // Agora 토큰 (입장 가능한 경우만)
    private Integer uid; // Agora UID

    // 방송 정보
    private String broadcasterNickname; // 방송자 닉네임
    private String broadcastTitle; // 방송 제목 (stream_logs.title)
    private Long startTime; // 방송 시작 시간
    private Long streamLogId; // stream_logs.id

    // 통계
    private Integer viewerCount; // 현재 시청자 수 (Redis)
    private Integer peakViewers; // 최고 시청자 수 (stream_logs.peak_viewers)
    private BigDecimal boostRate; // 부스트 배율 (stream_logs.boost_rate)
    private Long totalStreamTime; // 총 방송 시간 (users.total_stream_time_seconds)
}