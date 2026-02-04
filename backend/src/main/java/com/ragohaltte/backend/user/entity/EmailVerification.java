package com.ragohaltte.backend.user.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "email_verifications")
public class EmailVerification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String email;

    @Column(nullable = false, length = 6)
    private String code;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    private Boolean verified;

    @Column(nullable = false)
    private Long userId; // 요청한 유저 ID (Guest)

    @Builder
    public EmailVerification(String email, String code, Long userId) {
        this.email = email;
        this.code = code;
        this.userId = userId;
        this.expiresAt = LocalDateTime.now().plusMinutes(10); // 10분 유효
        this.verified = false;
    }

    public boolean isExpired() {
        return LocalDateTime.now().isAfter(expiresAt);
    }

    public void verify() {
        if (isExpired()) {
            throw new IllegalStateException("Verification code has expired");
        }
        this.verified = true;
    }
}
