package com.ragohaltte.backend.user.controller;

import com.ragohaltte.backend.user.dto.UserResponse;
import com.ragohaltte.backend.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "User API", description = "회원 관련 API (게스트 로그인 포함)")
public class UserController {

    private final UserService userService;

    @PostMapping("/guest")
    @Operation(summary = "게스트 로그인", description = "새로운 게스트 계정을 생성하고 JWT 토큰을 발급합니다.")
    public ResponseEntity<UserResponse> guestLogin() {
        return ResponseEntity.ok(userService.guestLogin());
    }
}
