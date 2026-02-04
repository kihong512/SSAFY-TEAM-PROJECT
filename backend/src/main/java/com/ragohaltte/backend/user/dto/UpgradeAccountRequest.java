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
    
    @jakarta.validation.constraints.Size(min = 2, max = 10, message = "닉네임은 2자 이상 10자 이하여야 합니다.")
    private String nickname;
    
    private String email;
}
