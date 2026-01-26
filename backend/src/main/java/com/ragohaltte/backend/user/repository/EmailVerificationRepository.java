package com.ragohaltte.backend.user.repository;

import com.ragohaltte.backend.user.entity.EmailVerification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EmailVerificationRepository extends JpaRepository<EmailVerification, Long> {
    Optional<EmailVerification> findTopByEmailOrderByExpiresAtDesc(String email);
    Optional<EmailVerification> findByEmailAndCode(String email, String code);
}
