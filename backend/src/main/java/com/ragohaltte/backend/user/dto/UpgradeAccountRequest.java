package com.ragohaltte.backend.user.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class UpgradeAccountRequest {
    private String loginId;
    private String password;
    private String nickname;
    private String email;
}
