package com.ragohaltte.backend.user.dto.password;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class ConfirmPasswordResetRequest {
    private String email;
    private String code;
    private String newPassword;
}
