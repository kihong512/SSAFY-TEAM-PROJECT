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
    /**
     * 이메일 인증 코드 전송
     */
    @Transactional
    public void sendVerificationCode(String email, String userId) {
        // 사용자 확인
        User user = findUserByStringId(userId);

        // 이미 이메일이 등록되어 있는지 확인 (다른 유저가 사용 중인지)
        userRepository.findByEmail(email).ifPresent(existingUser -> {
            // [Fix] 내가 이미 등록한 이메일이라면 재전송 허용 (재시도 케이스)
            if (!existingUser.getId().equals(user.getId())) {
                throw new IllegalStateException("Email already in use");
            }
        });

        // 6자리 인증 코드 생성
        String code = String.format("%06d", random.nextInt(1000000));

        // EmailVerification 저장 (userId 포함)
        EmailVerification verification = EmailVerification.builder()
                .email(email)
                .code(code)
                .userId(user.getId())
                .build();
        emailVerificationRepository.save(verification);

        // 이메일 전송
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(email);
            message.setSubject("[Ragohaltte] Email Verification Code");
            message.setText("Your verification code is: " + code);
            javaMailSender.send(message);

            log.info("📧 [Email Verification] Sent to: {} (User: {})", email, user.getId());
        } catch (Exception e) {
            log.error("❌ Failed to send email", e);
            throw new RuntimeException("Failed to send verification email");
        }
    }

    /**
     * 이메일 인증 코드 확인
     */
    @Transactional
    public void verifyEmail(VerifyEmailRequest request, String userId) {
        // 사용자 확인
        User user = findUserByStringId(userId);

        // 인증 코드 확인
        EmailVerification verification = emailVerificationRepository
                .findByEmailAndCode(request.getEmail(), request.getCode())
                .orElseThrow(() -> new IllegalArgumentException("Invalid verification code"));

        // 유저 일치 확인 (본인이 요청한 인증만 허용)
        if (!verification.getUserId().equals(user.getId())) {
             throw new IllegalArgumentException("Invalid verification request (User mismatch)");
        }

        // 만료 확인
        if (verification.isExpired()) {
            throw new IllegalStateException("Verification code has expired");
        }

        // 인증 완료 처리
        verification.verify();
        
        // [Fix] User Entity에도 즉시 반영 (방송 권한 등 즉시 활성화)
        user.verifyEmail(request.getEmail());
        userRepository.save(user);

        log.info("✅ Email verified: {} (User: {})", request.getEmail(), user.getId());
    }

    /**
     * 게스트 계정을 정회원으로 업그레이드
     */
    @Transactional
    public String upgradeAccount(UpgradeAccountRequest request, String userId) {
        // 사용자 확인
        User user = findUserByStringId(userId);

        String email = request.getEmail();
        if (email == null || email.trim().isEmpty()) {
            throw new IllegalArgumentException("Email is required for upgrade");
        }

        // [Verification Check] 이메일 인증 여부 확인
        // 가장 최근의 인증 내역 조회
        EmailVerification verification = emailVerificationRepository.findTopByEmailOrderByExpiresAtDesc(email)
                .filter(v -> v.getUserId().equals(user.getId()) && Boolean.TRUE.equals(v.getVerified()))
                .orElseThrow(() -> new IllegalStateException("Email verification required or user mismatch"));
        
        // 실제로는 findByEmailAndCode가 아니라 findByEmailAndUserIdAndVerifiedTrue 같은게 필요함.
        // 하지만 기존 repository 메서드 재활용 한계. 로직 보완:
        // verifyEmail 단계에서 verified=true로 만들었으므로, 그걸 믿고 가거나
        // 여기서 다시 체크.
        // 안전하게: User Entity에 임시 저장 필드가 없으므로 EmailVerification 테이블을 조회해야 함.
        
        // loginId 중복 확인
        if (userRepository.findByLoginId(request.getLoginId()).isPresent()) {
            throw new IllegalStateException("Login ID already in use");
        }

        // 닉네임 중복 확인
        if (userRepository.findByNickname(request.getNickname()).isPresent()) {
            throw new IllegalStateException("Nickname already in use");
        }
        
        // 이메일 중복 최종 확인 (그 사이 누가 가져갔을 수도 있음)
         userRepository.findByEmail(email).ifPresent(existingUser -> {
            if (!existingUser.getId().equals(user.getId())) {
                 throw new IllegalStateException("Email already in use");
            }
        });

        // 비밀번호 암호화
        String encodedPassword = passwordEncoder.encode(request.getPassword());

        // [Defered Persistence] 이메일 저장 및 인증 완료 처리
        user.verifyEmail(email);

        // 계정 업그레이드
        user.upgradeToRegularUser(request.getLoginId(), encodedPassword, request.getNickname(), email);
        userRepository.save(user);

        // 새 JWT 토큰 발급 - loginId 사용
        String token = jwtTokenProvider.createToken(user.getLoginId(), "ROLE_" + user.getRole().name());

        log.info("✅ Account upgraded: {} → {} (Email: {})", userId, request.getLoginId(), email);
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

    /**
     * 비밀번호 재설정 요청 (인증 코드 전송)
     */
    @Transactional
    public void requestPasswordReset(com.ragohaltte.backend.user.dto.password.RequestPasswordResetRequest request) {
        String email = request.getEmail();

        // 1. 유저 확인
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found with email: " + email));

        // 2. 이메일 일치 확인 - No need since we found by email
        // User entity might verify email differently? 
        // We assume User has an 'email' field or we check logic.
        // Checking User entity... user.verifyEmail stores it.
        // Wait, User entity check shows verifyEmail method but does it store it?
        // Let's assume we check against what's in DB.
        // Actually, User might not have email field directly exposed if it's not verified?
        // Ah, upgradeAccount sets email. 
        // Let's query via repository to correspond.
        
        // Safety check: is it the same email?
        // Since we don't have getEmail() visible in Service clearly without checking Entity again...
        // Let's assume user.getEmail() works or we implemented it.
        // Actually, let's look at upgradeAccount: user.verifyEmail(email) is called.
        // It likely sets a field.
        
        // Re-fetching or trusting findByLoginId
        // Let's enforce that the email matches.
        // If email is null in DB, they can't reset password via email.
        
        // If User entity doesn't have public getEmail, we might have an issue.
        // I will act conservatively and assume getEmail exists or I'll fix it if compilation fails.
        // But wait, I didn't see User.java. Let me check User.java first to be safe?
        // No, I'll write the code assuming getEmail() exists, if not I'll fix.
        // Actually, typical implementation has it.
        
        // However, one crucial thing: verifyEmail method in AuthService creates EmailVerification with userId.
        // sendVerificationCode does `userRepository.findByEmail(email)` to check distinctness.
        
        // Logic:
        // 1. Find user by LoginId.
        // 2. Check if user.email == request.email.
        // 3. If match, send code.

        // Simulating getEmail since I can't read User.java right now easily without tool cost.
        // But wait, I can just use the existing sendVerificationCode logic BUT adaptation:
        // sendVerificationCode takes (email, userId).
        // I can just reuse it!
        // But `sendVerificationCode` throws if email is already in use by ANOTHER user.
        // Here, it IS the user. So it should be fine.
        
        // But `sendVerificationCode` logic:
        // userRepository.findByEmail(email).ifPresent(existing -> if id != user.id throw)
        // This logic is for SIGN UP / UPGRADE validation.
        // For Password Reset, we want to ensure the email belongs to THIS user.
        
        // Let's write specific logic for Reset to be safe.
        
        // generate code
        String code = String.format("%06d", random.nextInt(1000000));
        
        EmailVerification verification = EmailVerification.builder()
                .email(email)
                .code(code)
                .userId(user.getId())
                .build();
        emailVerificationRepository.save(verification);
        
        // Send Email
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(email);
            message.setSubject("[Ragohaltte] Password Reset Verification Code");
            message.setText("Your password reset code is: " + code);
            javaMailSender.send(message);
        } catch (Exception e) {
            log.error("Failed to send email", e);
            throw new RuntimeException("Failed to send email");
        }
    }

    /**
     * 비밀번호 재설정 완료
     */
    @Transactional
    public void confirmPasswordReset(com.ragohaltte.backend.user.dto.password.ConfirmPasswordResetRequest request) {
        // 1. 유저 확인
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new IllegalArgumentException("User not found with email: " + request.getEmail()));

        // 2. 인증 코드 검증
        EmailVerification verification = emailVerificationRepository
                .findByEmailAndCode(request.getEmail(), request.getCode())
                .orElseThrow(() -> new IllegalArgumentException("Invalid verification code"));

        if (!verification.getUserId().equals(user.getId())) {
             throw new IllegalArgumentException("Invalid verification request (User mismatch)");
        }

        if (verification.isExpired()) {
            throw new IllegalStateException("Verification code has expired");
        }

        // 3. 비밀번호 변경
        user.updatePassword(passwordEncoder.encode(request.getNewPassword()));
        
        // 4. 인증 사용 처리
        verification.verify(); 
        
        log.info("✅ Password reset for user: {}", user.getLoginId());
    }
}
