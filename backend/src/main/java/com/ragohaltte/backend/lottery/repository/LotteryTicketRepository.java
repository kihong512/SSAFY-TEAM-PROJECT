package com.ragohaltte.backend.lottery.repository;

import com.ragohaltte.backend.lottery.entity.LotteryTicket;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LotteryTicketRepository extends JpaRepository<LotteryTicket, Long> {

    /**
     * 특정 사용자의 모든 티켓 조회 (최신순)
     */
    List<LotteryTicket> findAllByUserIdOrderByCreatedAtDesc(Long userId);

    /**
     * 특정 사용자의 미수령 당첨 티켓 조회
     */
    List<LotteryTicket> findByUserIdAndIsClaimedFalse(Long userId);
    
    // Additional methods for stats can be added later
}