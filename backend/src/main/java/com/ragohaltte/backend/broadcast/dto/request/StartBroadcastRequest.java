package com.ragohaltte.backend.broadcast.dto.request;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StartBroadcastRequest {
    private int userId;
    private String title;
}
