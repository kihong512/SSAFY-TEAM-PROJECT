package com.ragohaltte.backend.user.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateUserRequest {
    private String nickname;
    private String currentPassword;
    private String newPassword;
}
