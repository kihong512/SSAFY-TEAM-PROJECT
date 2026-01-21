package com.ragohaltte.backend.lottery.repository;

import com.ragohaltte.backend.lottery.entity.LotteryRound;
import com.ragohaltte.backend.lottery.entity.LotteryTicket;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LotteryTicketRepository extends JpaRepository<LotteryTicket, Long> {

    /**
     * 특정 사용자의 특정 라운드 티켓 조회
     */
    List<LotteryTicket> findByUserIdAndRoundNumber(Long userId, Integer roundNumber);

    /**
     * 특정 라운드의 특정 티켓 번호 조회
     */
    Optional<LotteryTicket> findByRoundAndTicketNumber(LotteryRound round, Integer ticketNumber);

    /**
     * 특정 사용자의 특정 라운드 티켓 개수
     */
    Integer countByUserIdAndRoundNumber(Long userId, Integer roundNumber);

    /**
     * 특정 사용자의 당첨 티켓 조회
     */
    List<LotteryTicket> findByUserIdAndIsWinnerTrueOrderByRoundNumberDesc(Long userId);
}