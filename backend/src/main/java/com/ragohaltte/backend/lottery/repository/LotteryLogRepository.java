package com.ragohaltte.backend.lottery.repository;

import com.ragohaltte.backend.lottery.entity.LotteryLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LotteryLogRepository extends JpaRepository<LotteryLog, Long> {

    /**
     * 특정 사용자의 로그 조회
     */
    List<LotteryLog> findByUserIdOrderByCreatedAtDesc(Long userId);

    /**
     * 특정 라운드의 로그 조회
     */
    List<LotteryLog> findByRoundNumberOrderByCreatedAtDesc(Integer roundNumber);

    /**
     * 특정 사용자의 특정 타입 로그 조회
     */
    List<LotteryLog> findByUserIdAndTypeOrderByCreatedAtDesc(Long userId, String type);
}