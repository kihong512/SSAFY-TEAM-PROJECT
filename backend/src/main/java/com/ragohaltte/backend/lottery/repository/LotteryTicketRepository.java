package com.ragohaltte.backend.lottery.repository;

import com.ragohaltte.backend.lottery.entity.LotteryRound;
import com.ragohaltte.backend.lottery.entity.LotteryTicket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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

    /**
     * 특정 라운드의 모든 티켓 조회 (참가자 목록용)
     */
    List<LotteryTicket> findByRoundNumberOrderByCreatedAtAsc(Integer roundNumber);

    /**
     * 특정 사용자가 참가한 모든 라운드 조회 (참가 내역용)
     */
    @Query("SELECT DISTINCT t.roundNumber FROM LotteryTicket t WHERE t.user.id = :userId ORDER BY t.roundNumber DESC")
    List<Integer> findDistinctRoundNumbersByUserId(@Param("userId") Long userId);

    /**
     * 특정 라운드의 총 티켓 개수 조회
     */
    long countByRound(LotteryRound round);

    /**
     * 특정 라운드의 티켓 구매 금액 총합 조회
     */
    @Query("SELECT COALESCE(SUM(t.purchasePrice), 0) FROM LotteryTicket t WHERE t.round = :round")
    java.math.BigDecimal sumPurchasePriceByRound(@Param("round") LotteryRound round);

    /**
     * 특정 라운드의 고유 참가자 수 조회 (중복 제거)
     */
    @Query("SELECT COUNT(DISTINCT t.user) FROM LotteryTicket t WHERE t.round = :round")
    long countDistinctUsersByRound(@Param("round") LotteryRound round);
    /**
     * 특정 라운드의 티켓 조회 (JOIN FETCH User) - N+1 방지
     */
    @Query("SELECT t FROM LotteryTicket t JOIN FETCH t.user WHERE t.roundNumber = :roundNumber ORDER BY t.createdAt ASC")
    List<LotteryTicket> findWithUserByRoundNumberOrderByCreatedAtAsc(@Param("roundNumber") Integer roundNumber);

    /**
     * 특정 사용자의 모든 티켓 조회 (JOIN FETCH Round) - N+1 방지
     */
    @Query("SELECT t FROM LotteryTicket t JOIN FETCH t.round WHERE t.user.id = :userId ORDER BY t.createdAt DESC")
    List<LotteryTicket> findWithRoundByUserIdOrderByCreatedAtDesc(@Param("userId") Long userId);
}