package com.ragohaltte.backend.snapshot.repository;

import com.ragohaltte.backend.snapshot.entity.UserSnapshot;
import com.ragohaltte.backend.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface UserSnapshotRepository extends JpaRepository<UserSnapshot, Long> {
    
    // Find all snapshots for a user, ordered by month
    List<UserSnapshot> findByUserOrderByMonthCountAsc(User user);
    
    // Find recent N snapshots for a user
    List<UserSnapshot> findTop12ByUserOrderByMonthCountDesc(User user);
    
    // 중복 생성 방지: 특정 월의 스냅샷 개수 조회
    long countByMonthCount(LocalDate monthCount);
    
    // 특정 월의 스냅샷 삭제 (재생성 전)
    void deleteByMonthCount(LocalDate monthCount);
}
