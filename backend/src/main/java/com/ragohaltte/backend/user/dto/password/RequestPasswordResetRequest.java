package com.ragohaltte.backend.user.dto.password;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class RequestPasswordResetRequest {
    private String email;
}
