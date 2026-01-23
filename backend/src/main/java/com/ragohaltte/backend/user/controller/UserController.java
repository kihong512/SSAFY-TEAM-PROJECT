package com.ragohaltte.backend.user.controller;

import com.ragohaltte.backend.common.security.CustomUserDetails;
import com.ragohaltte.backend.user.dto.UserResponse;
import com.ragohaltte.backend.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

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

    @GetMapping("/me")
    @Operation(summary = "내 정보 조회", description = "현재 로그인한 사용자의 정보를 조회합니다.")
    public ResponseEntity<UserResponse> getMyInfo(@AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(userService.getMyInfo(userDetails));
    }

    // ⚠️ TODO: 배포 전 반드시 삭제 필요 - 테스트용 API
    @PostMapping("/test/adjust-roi")
    @Operation(summary = "[테스트용] ROI 조정", description = "⚠️ 테스트 전용: 사용자의 잔액을 조정하여 ROI를 변경합니다. 배포 전 삭제 필요!")
    public ResponseEntity<UserResponse> adjustROI(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam int percentage) {
        return ResponseEntity.ok(userService.adjustROI(userDetails, percentage));
    }
}
