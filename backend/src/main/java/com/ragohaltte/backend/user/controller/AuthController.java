package com.ragohaltte.backend.user.controller;

import com.ragohaltte.backend.common.security.CustomUserDetails;
import com.ragohaltte.backend.user.dto.LoginRequest;
import com.ragohaltte.backend.user.dto.SendVerificationRequest;
import com.ragohaltte.backend.user.dto.UpgradeAccountRequest;
import com.ragohaltte.backend.user.dto.VerifyEmailRequest;
import com.ragohaltte.backend.user.service.AuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final com.ragohaltte.backend.common.security.JwtTokenProvider jwtTokenProvider;

    /**
     * 이메일 인증 코드 전송
     */
    @PostMapping("/send-verification")
    public ResponseEntity<?> sendVerification(
            @RequestBody SendVerificationRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        
        authService.sendVerificationCode(request.getEmail(), userDetails.getUsername());
        return ResponseEntity.ok(Map.of("message", "Verification code sent"));
    }

    /**
     * 이메일 인증 코드 확인
     */
    @PostMapping("/verify-email")
    public ResponseEntity<?> verifyEmail(
            @RequestBody VerifyEmailRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        
        authService.verifyEmail(request, userDetails.getUsername());
        return ResponseEntity.ok(Map.of("message", "Email verified successfully"));
    }

    /**
     * 게스트 계정을 정회원으로 업그레이드
     */
    @PostMapping("/upgrade")
    public ResponseEntity<?> upgradeAccount(
            @RequestBody UpgradeAccountRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        
        String token = authService.upgradeAccount(request, userDetails.getUsername());
        
        // [HttpOnly Cookie Migration]
        org.springframework.http.ResponseCookie cookie = jwtTokenProvider.createUserCookie(token);

        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.SET_COOKIE, cookie.toString())
                .body(Map.of(
                "token", token, // 프론트 호환성을 위해 남겨둠 (하지만 axios는 무시할 예정)
                "message", "Account upgraded successfully"
        ));
    }

    /**
     * 일반 로그인
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        String token = authService.login(request.getLoginId(), request.getPassword());
        
        // [HttpOnly Cookie Migration]
        org.springframework.http.ResponseCookie cookie = jwtTokenProvider.createUserCookie(token);

        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.SET_COOKIE, cookie.toString())
                .body(Map.of("token", token));
    }

    /**
     * 로그아웃 (쿠키 삭제)
     */
    @PostMapping("/logout")
    public ResponseEntity<?> logout() {
        // [HttpOnly Cookie Migration] 쿠키 만료 처리
        org.springframework.http.ResponseCookie cookie = jwtTokenProvider.createLogoutCookie();

        return ResponseEntity.ok()
                .header(org.springframework.http.HttpHeaders.SET_COOKIE, cookie.toString())
                .body(Map.of("message", "Logged out successfully"));
    }

    /**
     * 비밀번호 재설정 요청
     */
    @PostMapping("/password/reset/request")
    public ResponseEntity<?> requestPasswordReset(@RequestBody com.ragohaltte.backend.user.dto.password.RequestPasswordResetRequest request) {
        authService.requestPasswordReset(request);
        return ResponseEntity.ok(Map.of("message", "Verification code sent"));
    }

    /**
     * 비밀번호 재설정 확인 및 변경
     */
    @PostMapping("/password/reset/confirm")
    public ResponseEntity<?> confirmPasswordReset(@RequestBody com.ragohaltte.backend.user.dto.password.ConfirmPasswordResetRequest request) {
        authService.confirmPasswordReset(request);
        return ResponseEntity.ok(Map.of("message", "Password reset successfully"));
    }
}
