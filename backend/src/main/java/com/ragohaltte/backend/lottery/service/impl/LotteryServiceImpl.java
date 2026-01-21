package com.ragohaltte.backend.lottery.service.impl;

import com.ragohaltte.backend.lottery.dto.request.LotteryBuyRequest;
import com.ragohaltte.backend.lottery.dto.response.*;
import com.ragohaltte.backend.lottery.entity.LotteryLog;
import com.ragohaltte.backend.lottery.entity.LotteryLogType;
import com.ragohaltte.backend.lottery.entity.LotteryRound;
import com.ragohaltte.backend.lottery.entity.LotteryTicket;
import com.ragohaltte.backend.lottery.repository.LotteryLogRepository;
import com.ragohaltte.backend.lottery.repository.LotteryRoundRepository;
import com.ragohaltte.backend.lottery.repository.LotteryTicketRepository;
import com.ragohaltte.backend.lottery.service.LotteryService;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import com.ragohaltte.backend.lottery.dto.response.LotteryClaimResponse;
import com.ragohaltte.backend.lottery.dto.response.LotteryCurrentResponse;
import com.ragohaltte.backend.lottery.dto.response.LotteryHistoryResponse;
import com.ragohaltte.backend.lottery.dto.response.LotteryMyTicketsResponse;
import com.ragohaltte.backend.lottery.dto.response.LotteryResultResponse;
import com.ragohaltte.backend.lottery.dto.response.LotteryUnclaimedPrizesResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LotteryServiceImpl implements LotteryService {

        // 복권 시스템 상수
        private static final int DEFAULT_TARGET_SEQUENCE = 100; // 라운드당 목표 티켓 수
        private static final BigDecimal DEFAULT_UNIT_PRICE = BigDecimal.valueOf(1_000_000); // 티켓 가격 (100만원)
        private static final BigDecimal PRIZE_RATE = BigDecimal.valueOf(0.5); // 상금 비율 (50%)

        private final LotteryTicketRepository lotteryTicketRepository;
        private final LotteryRoundRepository lotteryRoundRepository;
        private final LotteryLogRepository lotteryLogRepository;
        private final UserRepository userRepository;

        private final Random random = new Random();

        @Override
        @Transactional
        public LotteryBuyResponse buyTickets(Long userId, LotteryBuyRequest request) {
                // 1. 사용자 조회
                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

                // 2. 현재 활성 라운드 조회 (없으면 생성)
                LotteryRound currentRound = getOrCreateActiveRound();

                // 3. 유효성 검사
                validatePurchase(user, currentRound, request.getTicketCount());

                // 4. 총 구매 비용 계산
                BigDecimal totalCost = currentRound.getUnitPrice()
                                .multiply(BigDecimal.valueOf(request.getTicketCount()));

                // 5. 사용자 잔액 차감
                user.withdraw(totalCost);

                // 6. 티켓 생성
                List<LotteryTicket> purchasedTickets = new ArrayList<>();
                for (int i = 0; i < request.getTicketCount(); i++) {
                        LotteryTicket ticket = createTicket(user, currentRound);
                        purchasedTickets.add(ticket);
                        lotteryTicketRepository.save(ticket);

                        // 라운드 상태 업데이트
                        currentRound.increaseSequence();
                        currentRound.addToPool(currentRound.getUnitPrice());
                }

                // 7. 구매 로그 저장
                savePurchaseLog(user, currentRound, request.getTicketCount(), totalCost);

                // 8. 100장 달성 시 추첨
                boolean drawingTriggered = false;
                LotteryBuyResponse.DrawingResult drawingResult = null;

                if (currentRound.getCurrentSequence() >= currentRound.getTargetSequence()) {
                        drawingResult = performDrawing(currentRound, userId);
                        drawingTriggered = true;
                }

                // 9. 응답 생성
                return LotteryBuyResponse.builder()
                                .purchasedTickets(convertToDto(purchasedTickets))
                                .ticketCount(request.getTicketCount())
                                .totalCost(totalCost)
                                .balance(user.getTotalBalance())
                                .currentRound(buildCurrentRoundDto(currentRound))
                                .drawingTriggered(drawingTriggered)
                                .drawingResult(drawingResult)
                                .build();
        }

        @Override
        public LotteryCurrentResponse getCurrentRound() {
                LotteryRound currentRound = getOrCreateActiveRound();

                return LotteryCurrentResponse.builder()
                                .roundNumber(currentRound.getRoundNumber())
                                .soldTickets(currentRound.getCurrentSequence())
                                .totalTickets(currentRound.getTargetSequence())
                                .ticketsRemaining(currentRound.getTargetSequence() - currentRound.getCurrentSequence())
                                .currentPool(currentRound.getTotalPool())
                                .prizeAmount(currentRound.getPrizeAmount())
                                .ticketPrice(currentRound.getUnitPrice())
                                .build();
        }

        @Override
        public LotteryMyTicketsResponse getMyTickets(Long userId) {
                LotteryRound currentRound = getOrCreateActiveRound();

                List<LotteryTicket> myTickets = lotteryTicketRepository
                                .findByUserIdAndRoundNumber(userId, currentRound.getRoundNumber());

                return LotteryMyTicketsResponse.builder()
                                .currentRoundNumber(currentRound.getRoundNumber())
                                .myTicketCount(myTickets.size())
                                .tickets(myTickets.stream()
                                                .map(ticket -> LotteryMyTicketsResponse.MyTicket.builder()
                                                                .ticketId(ticket.getId())
                                                                .roundNumber(ticket.getRoundNumber())
                                                                .ticketNumber(ticket.getTicketNumber())
                                                                .purchasePrice(ticket.getPurchasePrice())
                                                                .purchaseTime(ticket.getCreatedAt())
                                                                .isWinner(ticket.getIsWinner())
                                                                .build())
                                                .collect(Collectors.toList()))
                                .build();
        }

        @Override
        public LotteryResultResponse getRoundResult(Long userId, Integer roundId) {
                LotteryRound round = lotteryRoundRepository.findByRoundNumber(roundId)
                                .orElseThrow(() -> new IllegalArgumentException("해당 회차를 찾을 수 없습니다."));

                if (round.getWinnerTicketId() == null) {
                        throw new IllegalStateException("아직 추첨이 완료되지 않았습니다.");
                }

                LotteryTicket winningTicket = lotteryTicketRepository.findById(round.getWinnerTicketId())
                                .orElseThrow(() -> new IllegalArgumentException("당첨 티켓을 찾을 수 없습니다."));

                User winner = winningTicket.getUser();

                // 내가 당첨자인지 확인
                boolean isMyWin = winner.getId().equals(userId);

                return LotteryResultResponse.builder()
                                .roundNumber(round.getRoundNumber())
                                .winningTicketNumber(winningTicket.getTicketNumber())
                                .winnerNickname(winner.getNickname())
                                .winnerUserId(winner.getId())
                                .prizeAmount(round.getPrizeAmount())
                                .burnAmount(round.getBurnAmount())
                                .drawTime(round.getUpdatedAt())
                                .totalParticipants(round.getTargetSequence())
                                .isMyWin(isMyWin)
                                .build();
        }

        @Override
        public LotteryHistoryResponse getHistory() {
                List<LotteryRound> finishedRounds = lotteryRoundRepository
                                .findByWinnerTicketIdIsNotNullOrderByRoundNumberDesc();

                List<LotteryHistoryResponse.LotteryHistory> histories = finishedRounds.stream()
                                .map(round -> {
                                        LotteryTicket winningTicket = lotteryTicketRepository
                                                        .findById(round.getWinnerTicketId())
                                                        .orElseThrow();
                                        User winner = winningTicket.getUser();

                                        return LotteryHistoryResponse.LotteryHistory.builder()
                                                        .roundNumber(round.getRoundNumber())
                                                        .winningTicketNumber(winningTicket.getTicketNumber())
                                                        .winnerNickname(winner.getNickname())
                                                        .winnerUserId(winner.getId())
                                                        .prizeAmount(round.getPrizeAmount())
                                                        .burnAmount(round.getBurnAmount())
                                                        .drawTime(round.getUpdatedAt())
                                                        .totalParticipants(round.getTargetSequence())
                                                        .build();
                                })
                                .collect(Collectors.toList());

                return LotteryHistoryResponse.builder()
                                .totalRounds(histories.size())
                                .history(histories)
                                .build();
        }

        // ===== Private Helper Methods =====

        private LotteryRound getOrCreateActiveRound() {
                return lotteryRoundRepository
                                .findFirstByWinnerTicketIdIsNullOrderByRoundNumberDesc()
                                .filter(round -> round.getCurrentSequence() < round.getTargetSequence())
                                .orElseGet(this::createNewRound);
        }

        private LotteryRound createNewRound() {
                Integer nextRoundNumber = lotteryRoundRepository
                                .findFirstByOrderByRoundNumberDesc()
                                .map(round -> round.getRoundNumber() + 1)
                                .orElse(1);

                LotteryRound newRound = LotteryRound.builder()
                                .roundNumber(nextRoundNumber)
                                .currentSequence(0)
                                .targetSequence(DEFAULT_TARGET_SEQUENCE)
                                .unitPrice(DEFAULT_UNIT_PRICE)
                                .totalPool(BigDecimal.ZERO)
                                .prizeAmount(BigDecimal.ZERO)
                                .burnAmount(BigDecimal.ZERO)
                                .build();

                return lotteryRoundRepository.save(newRound);
        }

        private void validatePurchase(User user, LotteryRound round, Integer ticketCount) {
                // 잔액 확인
                BigDecimal totalCost = round.getUnitPrice().multiply(BigDecimal.valueOf(ticketCount));
                if (user.getTotalBalance().compareTo(totalCost) < 0) {
                        throw new IllegalArgumentException("INSUFFICIENT_BALANCE");
                }

                // 남은 티켓 수 확인
                int remainingTickets = round.getTargetSequence() - round.getCurrentSequence();
                if (ticketCount > remainingTickets) {
                        throw new IllegalArgumentException("EXCEEDS_ROUND_LIMIT");
                }
        }

        private LotteryTicket createTicket(User user, LotteryRound round) {
                return LotteryTicket.builder()
                                .user(user)
                                .round(round)
                                .roundNumber(round.getRoundNumber())
                                .ticketNumber(round.getCurrentSequence() + 1)
                                .purchasePrice(round.getUnitPrice())
                                .isWinner(false)
                                .build();
        }

        private void savePurchaseLog(User user, LotteryRound round, Integer ticketCount, BigDecimal totalCost) {
                LotteryLog log = LotteryLog.builder()
                                .user(user)
                                .roundNumber(round.getRoundNumber())
                                .prizeAmount(totalCost.negate())
                                .ticketCount(ticketCount)
                                .totalTickets(round.getCurrentSequence())
                                .type(LotteryLogType.PURCHASE)
                                .build();

                lotteryLogRepository.save(log);
        }

        private LotteryBuyResponse.DrawingResult performDrawing(LotteryRound round, Long currentUserId) {
                // 1. 1-100 중 랜덤 번호 추첨
                int winningNumber = random.nextInt(DEFAULT_TARGET_SEQUENCE) + 1;

                // 2. 당첨 티켓 조회
                LotteryTicket winningTicket = lotteryTicketRepository
                                .findByRoundAndTicketNumber(round, winningNumber)
                                .orElseThrow(() -> new IllegalStateException("당첨 티켓을 찾을 수 없습니다."));

                // 3. 당첨 처리
                winningTicket.setWinner();
                User winner = winningTicket.getUser();

                // 4. 상금 계산 (50%)
                BigDecimal prizeAmount = round.getTotalPool()
                                .multiply(PRIZE_RATE);
                BigDecimal burnAmount = round.getTotalPool().subtract(prizeAmount);

                // 5. 상금 지급
                winner.deposit(prizeAmount);

                // 6. 라운드 정보 업데이트
                round.finishRound(winningTicket.getId(), winner.getId(), prizeAmount, burnAmount);

                // 7. 당첨 로그 저장
                saveDrawLog(winner, round, prizeAmount);

                // 8. 응답 생성
                return LotteryBuyResponse.DrawingResult.builder()
                                .winningTicketNumber(winningNumber)
                                .winnerNickname(winner.getNickname())
                                .isMyWin(winner.getId().equals(currentUserId))
                                .build();
        }

        private void saveDrawLog(User winner, LotteryRound round, BigDecimal prizeAmount) {
                LotteryLog log = LotteryLog.builder()
                                .user(winner)
                                .roundNumber(round.getRoundNumber())
                                .prizeAmount(prizeAmount)
                                .ticketCount(1)
                                .totalTickets(round.getTargetSequence())
                                .type(LotteryLogType.DRAW)
                                .build();

                lotteryLogRepository.save(log);
        }

        private List<LotteryBuyResponse.PurchasedTicket> convertToDto(List<LotteryTicket> tickets) {
                return tickets.stream()
                                .map(ticket -> LotteryBuyResponse.PurchasedTicket.builder()
                                                .ticketId(ticket.getId())
                                                .roundNumber(ticket.getRoundNumber())
                                                .ticketNumber(ticket.getTicketNumber())
                                                .build())
                                .collect(Collectors.toList());
        }

        private LotteryBuyResponse.CurrentRound buildCurrentRoundDto(LotteryRound round) {
                return LotteryBuyResponse.CurrentRound.builder()
                                .roundNumber(round.getRoundNumber())
                                .soldTickets(round.getCurrentSequence())
                                .totalTickets(round.getTargetSequence())
                                .ticketsRemaining(round.getTargetSequence() - round.getCurrentSequence())
                                .currentPool(round.getTotalPool())
                                .prizeAmount(round.getPrizeAmount())
                                .build();
        }

        @Override
        public LotteryUnclaimedPrizesResponse getUnclaimedPrizes(Long userId) {
                // 미수령 당첨 라운드 조회
                List<LotteryRound> unclaimedRounds = lotteryRoundRepository
                                .findByWinnerUserIdAndPrizeClaimedFalse(userId);

                // 총 미수령 금액 계산
                BigDecimal totalUnclaimedAmount = unclaimedRounds.stream()
                                .map(LotteryRound::getPrizeAmount)
                                .reduce(BigDecimal.ZERO, BigDecimal::add);

                // DTO 변환
                List<LotteryUnclaimedPrizesResponse.UnclaimedPrize> prizes = unclaimedRounds.stream()
                                .map(round -> {
                                        LotteryTicket winningTicket = lotteryTicketRepository
                                                        .findById(round.getWinnerTicketId())
                                                        .orElseThrow();

                                        return LotteryUnclaimedPrizesResponse.UnclaimedPrize.builder()
                                                        .roundNumber(round.getRoundNumber())
                                                        .prizeAmount(round.getPrizeAmount())
                                                        .drawTime(round.getUpdatedAt())
                                                        .winningTicketNumber(winningTicket.getTicketNumber())
                                                        .build();
                                })
                                .collect(Collectors.toList());

                return LotteryUnclaimedPrizesResponse.builder()
                                .unclaimedCount(prizes.size())
                                .totalUnclaimedAmount(totalUnclaimedAmount)
                                .prizes(prizes)
                                .build();
        }

        @Override
        @Transactional
        public LotteryClaimResponse claimPrizes(Long userId) {
                // 1. 사용자 조회
                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

                // 2. 미수령 당첨 라운드 조회
                List<LotteryRound> unclaimedRounds = lotteryRoundRepository
                                .findByWinnerUserIdAndPrizeClaimedFalseOrWinnerUserIdAndPrizeClaimedIsNull(userId,
                                                userId);

                if (unclaimedRounds.isEmpty()) {
                        throw new IllegalStateException("수령할 당첨금이 없습니다.");
                }

                // 3. 총 수령 금액 계산
                BigDecimal totalClaimedAmount = unclaimedRounds.stream()
                                .map(LotteryRound::getPrizeAmount)
                                .reduce(BigDecimal.ZERO, BigDecimal::add);

                // 4. 사용자 잔액 증가
                user.deposit(totalClaimedAmount);

                // 5. 각 라운드 수령 처리 + 로그 저장
                for (LotteryRound round : unclaimedRounds) {
                        round.claimPrize();
                        saveClaimLog(user, round);
                }

                // 6. 응답 생성
                return LotteryClaimResponse.builder()
                                .claimedCount(unclaimedRounds.size())
                                .totalClaimedAmount(totalClaimedAmount)
                                .newBalance(user.getTotalBalance())
                                .build();
        }

        // ===== Private Helper Methods 추가 =====

        private void saveClaimLog(User user, LotteryRound round) {
                LotteryLog log = LotteryLog.builder()
                                .user(user)
                                .roundNumber(round.getRoundNumber())
                                .prizeAmount(round.getPrizeAmount())
                                .ticketCount(0)
                                .totalTickets(round.getTargetSequence())
                                .type(LotteryLogType.CLAIM)
                                .build();

                lotteryLogRepository.save(log);
        }
}