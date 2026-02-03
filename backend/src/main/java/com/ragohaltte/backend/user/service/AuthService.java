package com.ragohaltte.backend.user.service;

import com.ragohaltte.backend.common.security.JwtTokenProvider;
import com.ragohaltte.backend.user.dto.UpgradeAccountRequest;
import com.ragohaltte.backend.user.dto.VerifyEmailRequest;
import com.ragohaltte.backend.user.entity.EmailVerification;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.EmailVerificationRepository;
import com.ragohaltte.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final EmailVerificationRepository emailVerificationRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final JavaMailSender javaMailSender;

    private static final SecureRandom random = new SecureRandom();

    private User findUserByStringId(String userId) {
        if (userId == null || userId.trim().isEmpty()) {
            throw new IllegalArgumentException("User ID cannot be null or empty");
        }

        try {
            Long id = Long.parseLong(userId);
            return userRepository.findById(id)
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));
        } catch (NumberFormatException e) {
            // userId is guestIdentifier or loginId
            return userRepository.findByGuestIdentifier(userId)
                    .or(() -> userRepository.findByLoginId(userId))
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));
        }
    }

    /**
     * 이메일 인증 코드 전송
     */
    @Transactional
    public void sendVerificationCode(String email, String userId) {
        // 사용자 확인
        User user = findUserByStringId(userId);

        // 🔧 수정: 이메일 중복 확인 - 다른 사용자가 사용 중인 경우만 차단
        userRepository.findByEmail(email).ifPresent(existingUser -> {
            // 다른 사용자가 이미 사용 중인 이메일인 경우
            if (!existingUser.getId().equals(user.getId())) {
                throw new IllegalStateException("Email already in use");
            }
            // 동일 사용자의 이메일인 경우 (2단계에서 중단했던 경우)
            // → 재시도 허용: 새 인증 코드 발송
            log.info("📧 Resending verification code for same user: {}", email);
        });

        // 6자리 인증 코드 생성
        String code = String.format("%06d", random.nextInt(1000000));

        // EmailVerification 저장
        EmailVerification verification = EmailVerification.builder()
                .email(email)
                .code(code)
                .build();
        emailVerificationRepository.save(verification);

        // 이메일 전송
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(email);
            message.setSubject("[Ragohaltte] Email Verification Code");
            message.setText("Your verification code is: " + code);
            javaMailSender.send(message);

            log.info("📧 [Email Verification] Sent to: {}", email);
        } catch (Exception e) {
            log.error("❌ Failed to send email", e);
            throw new RuntimeException("Failed to send verification email");
        }
    }

    /**
     * 이메일 인증 코드 확인
     * 인증 코드만 검증하고, 실제 이메일은 계정 업그레이드 시점에 저장됩니다.
     * 인증 코드만 검증하고, 실제 이메일은 계정 업그레이드 시점에 저장됩니다.
     */
    @Transactional
    public void verifyEmail(VerifyEmailRequest request, String userId) {
        // 인증 코드 확인
        EmailVerification verification = emailVerificationRepository
                .findByEmailAndCode(request.getEmail(), request.getCode())
                .orElseThrow(() -> new IllegalArgumentException("Invalid verification code"));

        // 만료 확인
        if (verification.isExpired()) {
            throw new IllegalStateException("Verification code has expired");
        }

        // 인증 완료 (EmailVerification 테이블만 업데이트)
        // 인증 완료 (EmailVerification 테이블만 업데이트)
        verification.verify();

        // 🔧 변경: User 엔티티에는 이메일을 저장하지 않음
        // 이메일은 upgradeAccount()에서 계정 업그레이드와 함께 저장됨
        // user.verifyEmail(request.getEmail()); // 제거
        // userRepository.save(user); // 제거

        log.info("✅ Email code verified (not saved to User yet): {}", request.getEmail());
        log.info("✅ Email code verified (not saved to User yet): {}", request.getEmail());
    }

    /**
     * 게스트 계정을 정회원으로 업그레이드
     */
    @Transactional
    public String upgradeAccount(UpgradeAccountRequest request, String userId) {
        // 사용자 확인
        User user = findUserByStringId(userId);

        // 🔧 추가: 이메일 인증 확인
        // loginId(이메일)가 인증되었는지 확인
        boolean isEmailVerified = emailVerificationRepository
                .findByEmailAndCode(request.getLoginId(), null)
                .stream()
                .anyMatch(v -> v.getVerified() != null && v.getVerified());

        if (!isEmailVerified) {
            throw new IllegalStateException("Email not verified. Please verify your email first.");
        }

        // loginId 중복 확인
        if (userRepository.findByLoginId(request.getLoginId()).isPresent()) {
            throw new IllegalStateException("Login ID already in use");
        }

        // 닉네임 중복 확인
        if (userRepository.findByNickname(request.getNickname()).isPresent()) {
            throw new IllegalStateException("Nickname already in use");
        }

        // 비밀번호 암호화
        String encodedPassword = passwordEncoder.encode(request.getPassword());

        // 🔧 추가: 이메일 저장 및 인증 완료 처리
        user.verifyEmail(request.getLoginId());

        // 계정 업그레이드
        user.upgradeToRegularUser(request.getLoginId(), encodedPassword, request.getNickname());
        userRepository.save(user);

        // 새 JWT 토큰 발급 - loginId 사용
        String token = jwtTokenProvider.createToken(user.getLoginId(), "ROLE_" + user.getRole().name());

        log.info("✅ Account upgraded with email: {} → {}", userId, request.getLoginId());
        log.info("✅ Account upgraded with email: {} → {}", userId, request.getLoginId());
        return token;
    }

    /**
     * 일반 로그인
     */
    @Transactional(readOnly = true)
    public String login(String loginId, String password) {
        // 사용자 조회
        User user = userRepository.findByLoginId(loginId)
                .orElseThrow(() -> new IllegalArgumentException("Invalid login credentials"));

        // 비밀번호 확인
        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new IllegalArgumentException("Invalid login credentials");
        }

        // JWT 토큰 생성 - loginId 사용
        String token = jwtTokenProvider.createToken(user.getLoginId(), "ROLE_" + user.getRole().name());

        log.info("✅ User logged in: {}", loginId);
        return token;
    }
}
