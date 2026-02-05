package com.ragohaltte.backend.user.controller;

import java.util.HashMap;
import java.util.Map;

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
    private final com.ragohaltte.backend.common.security.JwtTokenProvider jwtTokenProvider;

    @PostMapping("/guest")
    @Operation(summary = "게스트 로그인", description = "새로운 게스트 계정을 생성하고 JWT 토큰을 발급합니다.")
    public ResponseEntity<UserResponse> guestLogin() {
        UserResponse response = userService.guestLogin();

        // [HttpOnly Cookie Migration]
        // Response Body에 있는 토큰을 꺼내서 쿠키로 구움
        String token = response.getToken();
        org.springframework.http.ResponseCookie cookie = jwtTokenProvider.createGuestCookie(token);

        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.SET_COOKIE, cookie.toString())
                .body(response);
    }

    @GetMapping("/random-nickname")
    @Operation(summary = "랜덤 닉네임 생성", description = "랜덤한 닉네임을 생성하여 반환합니다.")
    public ResponseEntity<Map<String, String>> getRandomNickname() {
        String nickname = userService.generateRandomNickname();
        Map<String, String> response = new HashMap<>();
        response.put("nickname", nickname);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    @Operation(summary = "내 정보 조회", description = "현재 로그인한 사용자의 정보를 조회합니다.")
    public ResponseEntity<UserResponse> getMyInfo(@AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(userService.getMyInfo(userDetails));
    }

    @PutMapping("/me")
    @Operation(summary = "프로필 업데이트", description = "현재 로그인한 사용자의 닉네임 및 비밀번호를 변경합니다.")
    public ResponseEntity<UserResponse> updateProfile(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody com.ragohaltte.backend.user.dto.UpdateUserRequest request) {
        UserResponse response = userService.updateProfile(
                userDetails,
                request.getNickname(),
                request.getCurrentPassword(),
                request.getNewPassword());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/check-password")
    @Operation(summary = "비밀번호 확인", description = "회원정보 수정을 위해 비밀번호가 일치하는지 확인합니다.")
    public ResponseEntity<Boolean> checkPassword(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody java.util.Map<String, String> request) {
        String password = request.get("password");
        return ResponseEntity.ok(userService.checkPassword(userDetails, password));
    }

    // ⚠️ TODO: 배포 전 반드시 삭제 필요 - 테스트용 API
    @PostMapping("/test/adjust-roi")
    @Operation(summary = "[테스트용] ROI 조정", description = "⚠️ 테스트 전용: 사용자의 잔액을 조정하여 ROI를 변경합니다. 배포 전 삭제 필요!")
    public ResponseEntity<UserResponse> adjustROI(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam int percentage) {
        return ResponseEntity.ok(userService.adjustROI(userDetails, percentage));
    }

    @GetMapping
    @Operation(summary = "[관리자] 전체 유저 조회", description = "모든 유저 목록을 조회합니다.")
    public ResponseEntity<java.util.List<UserResponse>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @PostMapping("/{userId}/balance")
    @Operation(summary = "[관리자] 유저 잔액 조정", description = "특정 유저의 잔액을 강제로 변경합니다.")
    public ResponseEntity<UserResponse> adminUpdateBalance(
            @PathVariable Long userId,
            @RequestParam java.math.BigDecimal amount) {
        return ResponseEntity.ok(userService.adminUpdateBalance(userId, amount));
    }

    @PostMapping("/{userId}/deposit")
    @Operation(summary = "[관리자] 유저 현금 입금", description = "특정 유저에게 현금을 입금합니다. 초기 자본금은 변경되지 않습니다.")
    public ResponseEntity<UserResponse> adminDepositCash(
            @PathVariable Long userId,
            @RequestParam java.math.BigDecimal amount) {
        return ResponseEntity.ok(userService.adminDepositCash(userId, amount));
    }

    @DeleteMapping("/{userId}")
    @Operation(summary = "[관리자] 유저 삭제 (추방)", description = "특정 유저를 삭제 처리(Soft Delete)합니다.")
    public ResponseEntity<Void> deleteUser(@PathVariable Long userId) {
        userService.deleteUser(userId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/me")
    @Operation(summary = "회원 탈퇴 (파산 선언)", description = "자신의 계정을 영구 삭제합니다. (복구 불가)")
    public ResponseEntity<Void> withdraw(@AuthenticationPrincipal CustomUserDetails userDetails) {
        userService.withdraw(userDetails.getUser());
        return ResponseEntity.noContent().build();
    }
}
