package com.ragohaltte.backend.user.repository;

import com.ragohaltte.backend.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByLoginId(String loginId);
    Optional<User> findByNickname(String nickname);
    Optional<User> findByGuestIdentifier(String guestIdentifier); // For Guest Login
    Optional<User> findByEmail(String email);
    boolean existsByGuestIdentifier(String guestIdentifier);

    long countByTotalBalanceGreaterThanAndIsDeletedFalse(java.math.BigDecimal totalBalance);
}