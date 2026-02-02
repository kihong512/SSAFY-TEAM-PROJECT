package com.ragohaltte.backend.user.dto;

import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.enums.UserRole;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@Builder
public class UserResponse {
    private Long id;
    private String nickname;
    private UserRole role;
    private BigDecimal totalBalance;
    private BigDecimal initialBalance; // 유저별 초기 자금 (프론트엔드 ROI 계산용)
    private BigDecimal roi;
    private Integer rank;
    private Boolean isStreaming;
    private String token; // JWT Token

    public static UserResponse from(User user, String token) {
        return UserResponse.builder()
                .id(user.getId())
                .nickname(user.getNickname())
                .role(user.getRole())
                .totalBalance(user.getTotalBalance())
                .initialBalance(user.getInitialBalance()) // 유저별 초기 자금 전달
                .token(token)
                .build();
    }

    public static UserResponse from(User user) {
        return from(user, null);
    }
}
