package com.ragohaltte.backend.lottery.repository;

import com.ragohaltte.backend.lottery.entity.LotteryRound;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LotteryRoundRepository extends JpaRepository<LotteryRound, Long> {

    /**
     * 라운드 번호로 조회
     */
    Optional<LotteryRound> findByRoundNumber(Integer roundNumber);

    /**
     * 당첨자가 없는 라운드 중 가장 최신 라운드 조회
     */
    Optional<LotteryRound> findFirstByWinnerTicketIdIsNullOrderByRoundNumberDesc();

    /**
     * 완료된 라운드 목록 조회 (당첨자가 있는 라운드)
     */
    List<LotteryRound> findByWinnerTicketIdIsNotNullOrderByRoundNumberDesc();

    /**
     * 특정 사용자의 미수령 당첨 라운드 조회 (prizeClaimed가 false인 경우만)
     */
    List<LotteryRound> findByWinnerUserIdAndPrizeClaimedFalse(Long winnerUserId);

    /**
     * 특정 사용자의 미수령 당첨 라운드 조회 (prizeClaimed가 false 또는 null)
     * claimPrizes에서 사용
     */
    List<LotteryRound> findByWinnerUserIdAndPrizeClaimedFalseOrWinnerUserIdAndPrizeClaimedIsNull(
            Long winnerUserId1, Long winnerUserId2);

    /**
     * 가장 최신 라운드 조회 (라운드 번호 최댓값)
     */
    Optional<LotteryRound> findFirstByOrderByRoundNumberDesc();

    /**
     * 당첨자가 없는 라운드 중 가장 최신 라운드 조회 (PESSIMISTIC_WRITE Lock)
     * 동시성 제어를 위해 별도 메서드로 정의 (findFirst -> findTop)
     */
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<LotteryRound> findTopByWinnerTicketIdIsNullOrderByRoundNumberDesc();

    /**
     * 가장 최신 라운드 조회 (PESSIMISTIC_WRITE Lock) - 라운드 생성 시 동시성 제어용
     */
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<LotteryRound> findTopByOrderByRoundNumberDesc();
}