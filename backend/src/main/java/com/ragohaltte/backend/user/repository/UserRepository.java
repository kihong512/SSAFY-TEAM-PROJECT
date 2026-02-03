package com.ragohaltte.backend.user.repository;

import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.enums.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByLoginId(String loginId);

    Optional<User> findByNickname(String nickname);

    Optional<User> findByGuestIdentifier(String guestIdentifier); // For Guest Login

    Optional<User> findByEmail(String email);

    boolean existsByGuestIdentifier(String guestIdentifier);

    long countByTotalBalanceGreaterThanAndIsDeletedFalse(java.math.BigDecimal totalBalance);

    // 스냅샷 생성용: 삭제되지 않은 일반 유저만 조회 (ADMIN 제외)
    Page<User> findByIsDeletedFalseAndRoleIn(List<UserRole> roles, Pageable pageable);

    // 스냅샷 생성용: 삭제되지 않은 일반 유저 수 조회 (ADMIN 제외)
    long countByIsDeletedFalseAndRoleIn(List<UserRole> roles);

    // 어드민 대시보드용: Fetch Join으로 Holding과 Asset을 한 번에 로딩 (N+1 문제 해결)
    @Query("SELECT DISTINCT u FROM User u " +
            "LEFT JOIN FETCH u.holdings h " +
            "LEFT JOIN FETCH h.asset")
    List<User> findAllWithHoldingsAndAssets();
}