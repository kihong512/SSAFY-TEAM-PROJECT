package com.ragohaltte.backend.broadcast.dto.response;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AgoraTokenResponse {
    private String token;
    private String appId;
    private int uid;
    private String channelName;
    private long expireTime;
}
