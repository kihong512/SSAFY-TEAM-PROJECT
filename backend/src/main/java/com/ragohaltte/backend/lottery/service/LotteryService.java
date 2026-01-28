package com.ragohaltte.backend.lottery.service;

import com.ragohaltte.backend.lottery.dto.request.LotteryBuyRequest;
import com.ragohaltte.backend.lottery.dto.response.*;

public interface LotteryService {

    /**
     * 복권 구매
     * 
     * @param userId  사용자 ID
     * @param request 구매 요청 정보
     * @return 구매 결과 (추첨 결과 포함 가능)
     */
    LotteryBuyResponse buyTickets(Long userId, LotteryBuyRequest request);

    /**
     * 현재 복권 라운드 조회
     * 
     * @return 현재 라운드 정보
     */
    LotteryCurrentResponse getCurrentRound();

    /**
     * 내 복권 티켓 조회
     * 
     * @param userId 사용자 ID
     * @return 내 티켓 목록
     */
    LotteryMyTicketsResponse getMyTickets(Long userId);

    /**
     * 특정 회차 추첨 결과 조회
     * 
     * @param userId  사용자 ID (당첨 여부 확인용)
     * @param roundId 회차 번호
     * @return 추첨 결과
     */
    LotteryResultResponse getRoundResult(Long userId, Integer roundId);

    /**
     * 복권 당첨 히스토리 조회
     * 
     * @return 히스토리 목록
     */
    LotteryHistoryResponse getHistory();

    /**
     * 내 미수령 당첨 금액 조회
     * 
     * @param userId 사용자 ID
     * @return 미수령 당첨 내역
     */
    LotteryUnclaimedPrizesResponse getUnclaimedPrizes(Long userId);

    /**
     * 당첨 금액 수령
     * 
     * @param userId 사용자 ID
     * @return 수령 결과 (총 수령 금액)
     */
    LotteryClaimResponse claimPrizes(Long userId);

    /**
     * 현재 라운드 참가자 목록 조회
     * 
     * @return 참가자 목록
     */
    LotteryParticipantsResponse getParticipants();

    /**
     * 최근 당첨자 목록 조회
     * 
     * @param limit 조회할 최대 개수 (기본 10)
     * @return 당첨자 목록
     */
    LotteryWinnersResponse getRecentWinners(Integer limit);

    /**
     * 내 당첨 내역 조회 (마이페이지용)
     * 
     * @param userId 사용자 ID
     * @return 내 당첨 내역
     */
    LotteryMyWinsResponse getMyWins(Long userId);

    /**
     * 내 참가 내역 조회 (마이페이지용)
     * 
     * @param userId 사용자 ID
     * @return 내 참가 내역
     */
    LotteryMyParticipationsResponse getMyParticipations(Long userId);

    /**
     * 방송 보상용 무료 티켓 발급
     * - 잔액 차감 없이 티켓 발급
     * - 상금 풀에는 시스템 자금으로 금액 추가
     *
     * @param userId 사용자 ID
     * @param count  발급할 티켓 수
     */
    void issueRewardTickets(Long userId, int count);
}