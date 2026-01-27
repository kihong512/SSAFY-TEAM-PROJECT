package com.ragohaltte.backend.broadcast.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@AllArgsConstructor
public class StartBroadcastResponse {
    private String appId; // Agora App ID
    private String channelName; // Agora 채널명
    private String token; // Agora 토큰
    private Integer uid; // Agora UID
    private String streamKey; // stream_logs.stream_key
    private Long streamLogId; // stream_logs.id
    private Long startTime; // 방송 시작 시간 (timestamp)
}