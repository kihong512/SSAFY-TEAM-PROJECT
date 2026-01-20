package com.ragohaltte.backend.broadcast.dto.request;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AgoraTokenRequest {
    private String channelName;
    private int uid;
    private boolean host;
}
