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
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LotteryServiceImpl implements LotteryService {

        // 복권 시스템 상수
        private static final int DEFAULT_TARGET_SEQUENCE = 100; // 라운드당 목표 티켓 수
        // private static final BigDecimal DEFAULT_UNIT_PRICE =
        // BigDecimal.valueOf(1_000); // 티켓 가격 (1,000원) - 테스트용 인하
        private static final BigDecimal PRIZE_RATE = BigDecimal.valueOf(0.5); // 상금 비율 (50%)

        private final LotteryTicketRepository lotteryTicketRepository;
        private final LotteryRoundRepository lotteryRoundRepository;
        private final LotteryLogRepository lotteryLogRepository;
        private final UserRepository userRepository;
        private final com.ragohaltte.backend.common.service.GameStateService gameStateService; // Changed
        private final org.springframework.messaging.simp.SimpMessagingTemplate messagingTemplate; // WebSocket 추가

        private final Random random = new Random();

        @Override
        @Transactional
        public LotteryBuyResponse buyTickets(Long userId, LotteryBuyRequest request) {
                // 1. 사용자 조회
                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

                int requestedCount = request.getTicketCount();
                if (requestedCount <= 0) {
                        throw new IllegalArgumentException("구매 수량은 1장 이상이어야 합니다.");
                }

                // 2. 현재 활성 라운드 조회 (가격 확인용)
                LotteryRound checkRound = getOrCreateActiveRoundWithLock();

                // 전체 필요 금액 검증
                BigDecimal currentPrice = checkRound.getUnitPrice();
                BigDecimal estimatedTotalCost = currentPrice.multiply(BigDecimal.valueOf(requestedCount));

                if (user.getTotalBalance().compareTo(estimatedTotalCost) < 0) {
                        String errorMsg = String.format("잔액이 부족합니다. (보유: %s원, 필요: %s원)",
                                        user.getTotalBalance(), estimatedTotalCost);
                        throw new IllegalArgumentException(errorMsg);
                }

                // (Original Step 2 removed as we moved it up)

                List<LotteryTicket> allPurchasedTickets = new ArrayList<>();
                int remainingToBuy = requestedCount;
                BigDecimal actualTotalCost = BigDecimal.ZERO;
                LotteryRound lastRound = null;
                boolean drawingTriggeredAny = false;
                LotteryBuyResponse.DrawingResult lastDrawingResult = null;

                // 순차 구매 루프 (잔여 수량이 없을 때까지 반복)
                while (remainingToBuy > 0) {
                        // A. 현재 활성 라운드 조회 (없으면 생성)
                        LotteryRound currentRound = getOrCreateActiveRoundWithLock();
                        lastRound = currentRound;

                        // B. 해당 라운드에서 구매 가능한 수량 계산
                        int availableInRound = currentRound.getTargetSequence() - currentRound.getCurrentSequence();
                        int buyInThisRound = Math.min(remainingToBuy, availableInRound);

                        // [안전장치] 만약 라운드가 꽉 찼는데 추첨이 안된 상태라면 (available=0), 강제로 추첨 시도 혹은 예외 처리
                        // getOrCreateActiveRoundWithLock이 이미 winnerTicketId==null인 것을 가져오므로,
                        // 꽉 찼으면(current == target) finish 처리되지 않은 좀비 라운드일 수 있음.
                        // [방어 로직] 락을 걸고 가져왔는데도 이미 꽉 차 있는 경우 (좀비 라운드 방지)
                        if (availableInRound <= 0) {
                                log.warn("⚠️ 꽉 찬 라운드({}) 발견. 강제 추첨 시도 후 다음 라운드로 진행.", currentRound.getRoundNumber());
                                performDrawingAndSave(currentRound, userId);
                                continue; // 루프 다시 돌아서 '새 라운드'를 가져오게 함
                        }

                        // C. 비용 계산 및 차감
                        BigDecimal batchCost = currentRound.getUnitPrice().multiply(BigDecimal.valueOf(buyInThisRound));
                        
                        // [Safety Check] 가격 변동으로 인한 잔액 부족 확인
                        if (user.getTotalBalance().compareTo(batchCost) < 0) {
                             throw new IllegalArgumentException(String.format("티켓 가격 변동으로 인해 잔액이 부족합니다. (필요: %s원, 보유: %s원)", 
                                batchCost, user.getTotalBalance()));
                        }

                        user.withdraw(batchCost);
                        actualTotalCost = actualTotalCost.add(batchCost);

                        // D. 숫자 미리 확보 (Bulk Reservation) & 메모리 상태 업데이트
                        int startSequence = currentRound.getCurrentSequence();
                        currentRound.updateSequence(startSequence + buyInThisRound); // 시퀀스 일괄 증가
                        currentRound.addToPool(batchCost); // 금액 일괄 증가

                        // E. 티켓 일괄 생성 (Memory)
                        List<LotteryTicket> newTickets = new ArrayList<>();
                        for (int i = 1; i <= buyInThisRound; i++) {
                                LotteryTicket ticket = LotteryTicket.builder()
                                        .user(user)
                                        .round(currentRound)
                                        .roundNumber(currentRound.getRoundNumber())
                                        .ticketNumber(startSequence + i) // 31, 32, 33... 순차 할당
                                        .purchasePrice(currentRound.getUnitPrice())
                                        .isWinner(false)
                                        .build();
                                newTickets.add(ticket);
                        }
                        
                        // F. 티켓 일괄 저장 (Batch Insert)
                        // saveAll 최적화를 위해선 jdbc.batch_size 설정 등이 필요하지만, 코드 레벨에선 이것이 최선
                        lotteryTicketRepository.saveAll(newTickets);
                        allPurchasedTickets.addAll(newTickets);
                        
                        // Round 엔티티의 tickets 컬렉션에도 추가 (JPA 영속성 컨텍스트 동기화)
                        currentRound.getTickets().addAll(newTickets);

                        // G. 라운드 상태 저장 (Update)
                        lotteryRoundRepository.saveAndFlush(currentRound);

                        // H. 로그 및 알림
                        savePurchaseLog(user, currentRound, buyInThisRound, batchCost);
                        broadcastTicketUpdate(currentRound);

                        // I. 추첨 조건 달성 확인
                        if (currentRound.getCurrentSequence() >= currentRound.getTargetSequence()) {
                                lastDrawingResult = performDrawingAndSave(currentRound, userId);
                                drawingTriggeredAny = true;
                        }

                        // J. 남은 수량 갱신
                        remainingToBuy -= buyInThisRound;
                }

                // 10. 응답 생성
                return LotteryBuyResponse.builder()
                                .purchasedTickets(convertToDto(allPurchasedTickets))
                                .ticketCount(requestedCount)
                                .totalCost(actualTotalCost)
                                .balance(user.getTotalBalance())
                                .currentRound(buildCurrentRoundDto(lastRound)) // 마지막으로 참여한 라운드 정보
                                .drawingTriggered(drawingTriggeredAny)
                                .drawingResult(lastDrawingResult)
                                .build();
        }

        /**
         * 추첨 수행 및 라운드 상태 즉시 저장 (Helper)
         */
        private LotteryBuyResponse.DrawingResult performDrawingAndSave(LotteryRound round, Long currentUserId) {
                LotteryBuyResponse.DrawingResult result = performDrawing(round, currentUserId);
                lotteryRoundRepository.saveAndFlush(round); // [CRITICAL] 추첨 상태 즉시 반영
                return result;
        }

        @Override
        @Transactional
        public LotteryCurrentResponse getCurrentRound() {
                LotteryRound currentRound = getOrCreateActiveRound();

                // [Robust Fix] DB의 LotteryTicket 테이블을 직접 카운트하여 "절대적인 진실(Source of Truth)"을
                // 가져옵니다.
                long totalRoundTicketsAllUsers = lotteryTicketRepository.countByRound(currentRound);

                // [DEBUG LOG] 추가
                log.info("🔍 [DEBUG] getCurrentRound Ticket Check - Round: {}, DB_Count: {}",
                                currentRound.getRoundNumber(), totalRoundTicketsAllUsers);

                // 만약 LotteryRound 엔티티의 기록(currentSequence)과 실제 티켓 수(totalRoundTicketsAllUsers)가
                // 다르면
                // 이번 조회 요청을 기회로 삼아 DB를 수정(Self-repair)합니다.
                if (currentRound.getCurrentSequence() != totalRoundTicketsAllUsers) {
                        log.warn("🚨 [Data Mismatch in getCurrentRound] DB Sequence ({}) != Total Actual Tickets ({}). Self-repairing...",
                                        currentRound.getCurrentSequence(), totalRoundTicketsAllUsers);

                        currentRound.updateSequence((int) totalRoundTicketsAllUsers);
                        lotteryRoundRepository.saveAndFlush(currentRound);
                        log.info("✅ [Self-repair] Synced sequence to {}", totalRoundTicketsAllUsers);
                } else {
                        log.info("✅ [Data Sync OK] Round {} is consistent.", currentRound.getRoundNumber());
                }

                // 참가자 수 조회
                long totalParticipants = lotteryTicketRepository.countDistinctUsersByRound(currentRound);

                return LotteryCurrentResponse.builder()
                                .roundNumber(currentRound.getRoundNumber())
                                .soldTickets((int) totalRoundTicketsAllUsers) // 엔티티 필드가 아닌, 방금 조회한 확실한 값을 사용
                                .totalTickets(currentRound.getTargetSequence())
                                // 잔여량도 조회한 확실한 값으로 계산
                                .ticketsRemaining(currentRound.getTargetSequence() - (int) totalRoundTicketsAllUsers)
                                .currentPool(currentRound.getTotalPool())
                                .prizeAmount(currentRound.getPrizeAmount())
                                .ticketPrice(currentRound.getUnitPrice())
                                .totalParticipants((int) totalParticipants)
                                .build();
        }

        @Override
        @Transactional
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
                                .winnerNickname(maskNickname(winner.getNickname()))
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
                                                        .winnerNickname(maskNickname(winner.getNickname()))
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
                LotteryRound round = lotteryRoundRepository
                                .findFirstByWinnerTicketIdIsNullOrderByRoundNumberDesc()
                                .filter(r -> r.getCurrentSequence() < r.getTargetSequence())
                                .orElseGet(this::createNewRound);
                ensureRoundConsistency(round);
                return round;
        }

        private LotteryRound getOrCreateActiveRoundWithLock() {
                LotteryRound round = lotteryRoundRepository
                                .findTopByWinnerTicketIdIsNullOrderByRoundNumberDesc()
                                .filter(r -> r.getCurrentSequence() < r.getTargetSequence())
                                .orElseGet(this::createNewRound);
                ensureRoundConsistency(round);
                return round;
        }

        /**
         * 라운드 상태 불일치 시 자동 복구 (Self-Healing)
         */
        private void ensureRoundConsistency(LotteryRound round) {
                // 특정 사용자가 아닌, 해당 라운드의 "전체" 티켓 수를 카운트합니다.
                long totalRoundTicketsAllUsers = lotteryTicketRepository.countByRound(round);

                if (round.getCurrentSequence() != totalRoundTicketsAllUsers) {
                        log.warn("🚨 [Data Mismatch Detected] Round {}: DB Sequence ({}) != Total Actual Tickets ({}). Self-repairing (All Users)...",
                                        round.getRoundNumber(), round.getCurrentSequence(), totalRoundTicketsAllUsers);

                        round.updateSequence((int) totalRoundTicketsAllUsers);
                        lotteryRoundRepository.saveAndFlush(round);
                        log.info("✅ [Self-Repair Completed] Round Sequence Updated to Total {}",
                                        totalRoundTicketsAllUsers);
                }
        }

        private LotteryRound createNewRound() {
                // [Concurrency Fix] 라운드 생성 시 PESSIMISTIC_LOCK을 사용하여 동시성 제어
                // 가장 최신 라운드를 락을 걸고 조회
                java.util.Optional<LotteryRound> latestRoundOpt = lotteryRoundRepository.findTopByOrderByRoundNumberDesc();

                // 1. 만약 최신 라운드가 존재하고, 그 라운드가 활성 상태라면(아직 당첨자 없고 꽉 차지 않음),
                //    새로 만들지 말고 그 라운드를 반환 (Double Check Locking 패턴)
                if (latestRoundOpt.isPresent()) {
                    LotteryRound latest = latestRoundOpt.get();
                    if (latest.getWinnerTicketId() == null && latest.getCurrentSequence() < latest.getTargetSequence()) {
                        log.info("♻️ [Concurrency Double-Check] Found existing active Round {}. Reusing it.", latest.getRoundNumber());
                        return latest;
                    }
                }

                Integer nextRoundNumber = latestRoundOpt
                                .map(round -> round.getRoundNumber() + 1)
                                .orElse(1);

                // Check for scheduled price change (Read-Only)
                BigDecimal nextPrice = gameStateService.getEffectivePrice(nextRoundNumber);

                LotteryRound newRound = LotteryRound.builder()
                                .roundNumber(nextRoundNumber)
                                .currentSequence(0)
                                .targetSequence(DEFAULT_TARGET_SEQUENCE)
                                .unitPrice(nextPrice) // Dynamic Price (possibly updated)
                                .totalPool(BigDecimal.ZERO)
                                .prizeAmount(BigDecimal.ZERO)
                                .burnAmount(BigDecimal.ZERO)
                                .build();

                log.info("🆕 Created New Round {} with price {}", nextRoundNumber, nextPrice);
                return lotteryRoundRepository.save(newRound);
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

                // 4. 상금 계산 (실제 판매된 티켓 금액의 합산 기준)
                BigDecimal actualTotalPool = lotteryTicketRepository.sumPurchasePriceByRound(round);
                BigDecimal prizeAmount = actualTotalPool.multiply(PRIZE_RATE);
                BigDecimal burnAmount = actualTotalPool.subtract(prizeAmount);

                // 라운드 정보에 실제 합산 금액 반영 (Self-Correction)
                round.setTotalPool(actualTotalPool); // Setter 필요 (Entity에 추가해야 함) 또는 Reflection/Builder

                // 5. 상금 지급
                winner.deposit(prizeAmount);

                // 6. 라운드 정보 업데이트
                round.finishRound(winningTicket.getId(), winner.getId(), prizeAmount, burnAmount);

                // 7. 당첨 로그 저장
                saveDrawLog(winner, round, prizeAmount);

                // 8. WebSocket 브로드캐스트 - 추첨 완료 알림
                broadcastDrawingCompleted(round, winningTicket, winner);

                // 9. 응답 생성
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

        // ===== 신규 메서드 구현 =====

        @Override
        @Transactional
        public void issueRewardTickets(Long userId, int count) {
                if (count <= 0)
                        return;

                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

                int remainingToBuy = count;

                // 순차 발급 루프 (무료 발급)
                while (remainingToBuy > 0) {
                        LotteryRound currentRound = getOrCreateActiveRoundWithLock();

                        int availableInRound = currentRound.getTargetSequence() - currentRound.getCurrentSequence();
                        int grantInThisRound = Math.min(remainingToBuy, availableInRound);

                        // [Safety] Full Round - 꽉 찬 라운드 발견 시 추첨 후 다음 라운드로
                        if (grantInThisRound <= 0) {
                                log.warn("⚠️ 보상 티켓 발급 중 꽉 찬 라운드({}) 발견. 강제 추첨 후 다음 라운드로 진행.", 
                                        currentRound.getRoundNumber());
                                performDrawingAndSave(currentRound, userId);
                                continue;
                        }

                        // [Reward] No money deduction from user - System covers the cost
                        BigDecimal batchCost = currentRound.getUnitPrice().multiply(BigDecimal.valueOf(grantInThisRound));

                        // ⭐ [CRITICAL FIX] 티켓 번호 충돌 방지: buyTickets와 동일하게 벌크 예약 방식 사용
                        // D. 숫자 미리 확보 (Bulk Reservation) & 메모리 상태 업데이트
                        int startSequence = currentRound.getCurrentSequence();
                        currentRound.updateSequence(startSequence + grantInThisRound); // 시퀀스 일괄 증가
                        currentRound.addToPool(batchCost); // 금액 일괄 증가

                        // E. 티켓 일괄 생성 (Memory)
                        List<LotteryTicket> rewardTickets = new ArrayList<>();
                        for (int i = 1; i <= grantInThisRound; i++) {
                                LotteryTicket ticket = LotteryTicket.builder()
                                        .user(user)
                                        .round(currentRound)
                                        .roundNumber(currentRound.getRoundNumber())
                                        .ticketNumber(startSequence + i) // 벌크 예약된 범위 내에서 순차 할당
                                        .purchasePrice(currentRound.getUnitPrice())
                                        .isWinner(false)
                                        .build();
                                rewardTickets.add(ticket);
                        }

                        // F. 티켓 일괄 저장 (Batch Insert) - 중복 방지
                        lotteryTicketRepository.saveAll(rewardTickets);
                        
                        // Round 엔티티의 tickets 컬렉션에도 추가 (JPA 영속성 컨텍스트 동기화)
                        currentRound.getTickets().addAll(rewardTickets);

                        // G. 라운드 상태 저장 (Update)
                        lotteryRoundRepository.saveAndFlush(currentRound);

                        // H. 로그 및 알림 (보상은 비용 0으로 기록)
                        savePurchaseLog(user, currentRound, grantInThisRound, BigDecimal.ZERO);
                        broadcastTicketUpdate(currentRound);

                        // I. 추첨 조건 달성 확인
                        if (currentRound.getCurrentSequence() >= currentRound.getTargetSequence()) {
                                performDrawingAndSave(currentRound, userId);
                        }

                        remainingToBuy -= grantInThisRound;
                }
                log.info("🎁 Granted {} reward tickets to user {}", count, user.getNickname());
        }

        @Override
        @Transactional
        public LotteryParticipantsResponse getParticipants() {
                // 현재 활성 라운드 조회
                LotteryRound currentRound = getOrCreateActiveRound();

                log.info("🔍 [DEBUG] getParticipants - Current Round: {}", currentRound.getRoundNumber());

                // 현재 라운드의 모든 티켓 조회 (Fetch Join User)
                List<LotteryTicket> allTickets = lotteryTicketRepository
                                .findWithUserByRoundNumberOrderByCreatedAtAsc(currentRound.getRoundNumber());

                log.info("🔍 [DEBUG] getParticipants - Found {} tickets for Round {}",
                                allTickets.size(), currentRound.getRoundNumber());

                // 사용자별로 그룹화하여 참가자 정보 생성
                java.util.Map<Long, LotteryParticipantsResponse.Participant> participantMap = new java.util.LinkedHashMap<>();

                for (LotteryTicket ticket : allTickets) {
                        User user = ticket.getUser();
                        Long userId = user.getId();

                        if (!participantMap.containsKey(userId)) {
                                // 첫 티켓인 경우 참가자 정보 생성
                                participantMap.put(userId, LotteryParticipantsResponse.Participant.builder()
                                                .userId(userId)
                                                .nickname(user.getNickname())
                                                .ticketCount(1)
                                                .roi(BigDecimal.ZERO) // TODO: 실제 ROI 계산 로직 추가 필요
                                                .participatedAt(ticket.getCreatedAt())
                                                .isWinner(ticket.getIsWinner() != null && ticket.getIsWinner())
                                                .build());
                        } else {
                                // 이미 있는 참가자인 경우 티켓 수만 증가
                                LotteryParticipantsResponse.Participant existing = participantMap.get(userId);
                                participantMap.put(userId, LotteryParticipantsResponse.Participant.builder()
                                                .userId(existing.getUserId())
                                                .nickname(existing.getNickname())
                                                .ticketCount(existing.getTicketCount() + 1)
                                                .roi(existing.getRoi())
                                                .participatedAt(existing.getParticipatedAt())
                                                .isWinner(existing.getIsWinner()
                                                                || (ticket.getIsWinner() != null
                                                                                && ticket.getIsWinner()))
                                                .build());
                        }
                }

                return LotteryParticipantsResponse.builder()
                                .currentRoundNumber(currentRound.getRoundNumber())
                                .totalParticipants(participantMap.size())
                                .participants(new ArrayList<>(participantMap.values()))
                                .build();
        }

        @Override
        public LotteryWinnersResponse getRecentWinners(Integer limit) {
                // 기본값 10
                int queryLimit = (limit != null && limit > 0) ? limit : 10;

                // 완료된 라운드 조회 (최신순)
                List<LotteryRound> finishedRounds = lotteryRoundRepository
                                .findByWinnerTicketIdIsNotNullOrderByRoundNumberDesc();

                // limit 적용
                List<LotteryRound> limitedRounds = finishedRounds.stream()
                                .limit(queryLimit)
                                .collect(Collectors.toList());

                // 당첨자 정보 생성
                List<LotteryWinnersResponse.Winner> winners = limitedRounds.stream()
                                .map(round -> {
                                        LotteryTicket winningTicket = lotteryTicketRepository
                                                        .findById(round.getWinnerTicketId())
                                                        .orElseThrow();
                                        User winner = winningTicket.getUser();

                                        return LotteryWinnersResponse.Winner.builder()
                                                        .roundNumber(round.getRoundNumber())
                                                        .userId(winner.getId())
                                                        .nickname(maskNickname(winner.getNickname()))
                                                        .winningTicketNumber(winningTicket.getTicketNumber())
                                                        .prizeAmount(round.getPrizeAmount())
                                                        .drawTime(round.getUpdatedAt())
                                                        .build();
                                })
                                .collect(Collectors.toList());

                return LotteryWinnersResponse.builder()
                                .totalWinners(winners.size())
                                .winners(winners)
                                .build();
        }

        @Override
        public LotteryMyWinsResponse getMyWins(Long userId) {
                // 내가 당첨된 라운드 조회
                List<LotteryRound> myWinRounds = lotteryRoundRepository
                                .findByWinnerTicketIdIsNotNullOrderByRoundNumberDesc()
                                .stream()
                                .filter(round -> round.getWinnerUserId().equals(userId))
                                .collect(Collectors.toList());

                // 총 당첨 금액 계산
                BigDecimal totalPrizeAmount = myWinRounds.stream()
                                .map(LotteryRound::getPrizeAmount)
                                .reduce(BigDecimal.ZERO, BigDecimal::add);

                // 당첨 내역 생성
                List<LotteryMyWinsResponse.MyWin> wins = myWinRounds.stream()
                                .map(round -> {
                                        LotteryTicket winningTicket = lotteryTicketRepository
                                                        .findById(round.getWinnerTicketId())
                                                        .orElseThrow();

                                        return LotteryMyWinsResponse.MyWin.builder()
                                                        .roundNumber(round.getRoundNumber())
                                                        .title(round.getRoundNumber() + "회차 추첨")
                                                        .prize(round.getPrizeAmount())
                                                        .wonAt(round.getUpdatedAt())
                                                        .rank(1) // 항상 1등
                                                        .winningTicketNumber(winningTicket.getTicketNumber())
                                                        .build();
                                })
                                .collect(Collectors.toList());

                return LotteryMyWinsResponse.builder()
                                .totalWins(wins.size())
                                .totalPrizeAmount(totalPrizeAmount)
                                .wins(wins)
                                .build();
        }

        @Override
        public LotteryMyParticipationsResponse getMyParticipations(Long userId) {
                // [N+1 해결] 사용자의 모든 티켓을 라운드 정보와 함께 한 번에 조회 (Fetch Join Round)
                List<LotteryTicket> allMyTickets = lotteryTicketRepository
                                .findWithRoundByUserIdOrderByCreatedAtDesc(userId);

                // 라운드별로 티켓 그룹화 (Memory Operation)
                java.util.Map<Integer, List<LotteryTicket>> ticketsByRound = allMyTickets.stream()
                                .collect(Collectors.groupingBy(LotteryTicket::getRoundNumber, java.util.LinkedHashMap::new,
                                                Collectors.toList()));

                List<LotteryMyParticipationsResponse.MyParticipation> participations = new ArrayList<>();

                for (java.util.Map.Entry<Integer, List<LotteryTicket>> entry : ticketsByRound.entrySet()) {
                        Integer roundNumber = entry.getKey();
                        List<LotteryTicket> tickets = entry.getValue();

                        if (tickets.isEmpty())
                                continue;

                        // Round 정보는 티켓에 Join되어 있으므로 첫 번째 티켓에서 가져옴 (추가 쿼리 없음)
                        LotteryRound round = tickets.get(0).getRound();

                        // 첫 구매 시간
                        java.time.LocalDateTime participatedAt = tickets.get(tickets.size() - 1).getCreatedAt(); // DESC 정렬이므로 마지막이 가장 빠름 (또는 min 계산)
                        // DESC 정렬이므로 0번 인덱스가 가장 최근(늦은) 시간. 가장 빠른 시간은 리스트의 마지막 요소.
                        // 정확성을 위해 stream min 재확인
                         participatedAt = tickets.stream()
                                         .map(LotteryTicket::getCreatedAt)
                                         .min(java.time.LocalDateTime::compareTo)
                                         .orElse(null);


                        // 당첨 여부 확인 (Round 정보 활용)
                        boolean isWinner = round.getWinnerUserId() != null && round.getWinnerUserId().equals(userId);

                        // 라운드 상태
                        String status = round.isFinished() ? "ENDED" : "ACTIVE";

                        participations.add(LotteryMyParticipationsResponse.MyParticipation.builder()
                                        .roundNumber(roundNumber)
                                        .title(roundNumber + "회차 추첨")
                                        .ticketCount(tickets.size())
                                        .participatedAt(participatedAt)
                                        .isWinner(isWinner)
                                        .status(status)
                                        .build());
                }

                return LotteryMyParticipationsResponse.builder()
                                .totalParticipations(participations.size())
                                .participations(participations)
                                .build();
        }

        // ===== Private Helper Methods for Privacy =====

        private String maskNickname(String nickname) {
                if (nickname == null || nickname.length() < 2) {
                        return nickname;
                }
                int length = nickname.length();
                if (length == 2) {
                        return nickname.charAt(0) + "*";
                }
                return nickname.charAt(0) + "*".repeat(length - 2) + nickname.charAt(length - 1);
        }

        // ===== WebSocket 브로드캐스트 메서드 =====

        /**
         * 티켓 구매 시 WebSocket 메시지 브로드캐스트
         */
        private void broadcastTicketUpdate(LotteryRound round) {
                try {
                        java.util.Map<String, Object> message = new java.util.HashMap<>();
                        message.put("type", "TICKET_PURCHASED");
                        message.put("roundNumber", round.getRoundNumber());
                        message.put("soldTickets", round.getCurrentSequence());
                        message.put("totalTickets", round.getTargetSequence());
                        message.put("availableTickets", round.getTargetSequence() - round.getCurrentSequence());
                        message.put("ticketPrice", round.getUnitPrice()); // 실시간 가격 반영

                        messagingTemplate.convertAndSend("/topic/lottery/updates", message);
                        log.info("📡 WebSocket 브로드캐스트: 티켓 구매 ({}장 판매)", round.getCurrentSequence());
                } catch (Exception e) {
                        log.error("WebSocket 브로드캐스트 실패: {}", e.getMessage());
                }
        }

        /**
         * 추첨 완료 시 WebSocket 메시지 브로드캐스트
         */
        private void broadcastDrawingCompleted(LotteryRound round, LotteryTicket winningTicket, User winner) {
                // 메시지 데이터 미리 생성 (Lazy Loading 방지 및 데이터 캡처)
                java.util.Map<String, Object> message = new java.util.HashMap<>();
                message.put("type", "DRAWING_COMPLETED");
                message.put("roundNumber", round.getRoundNumber());
                message.put("winningTicketNumber", winningTicket.getTicketNumber());
                message.put("winnerNickname", maskNickname(winner.getNickname()));
                message.put("prizeAmount", round.getPrizeAmount());
                message.put("ticketPrice", round.getUnitPrice());

                // 실제 전송 작업을 수행하는 Runnable
                Runnable sendTask = () -> {
                        try {
                                messagingTemplate.convertAndSend("/topic/lottery/updates", message);
                                log.info("📡 WebSocket 브로드캐스트: 추첨 완료 ({}회차, 당첨자: {})",
                                                round.getRoundNumber(), winner.getNickname());
                        } catch (Exception e) {
                                log.error("WebSocket 브로드캐스트 실패: {}", e.getMessage());
                        }
                };

                // 트랜잭션 활성화 여부 확인 후 분기 처리
                if (TransactionSynchronizationManager.isSynchronizationActive()) {
                        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                                @Override
                                public void afterCommit() {
                                        sendTask.run();
                                }
                        });
                        log.info("⏳ 추첨 알림 발송이 트랜잭션 커밋 이후로 예약되었습니다.");
                } else {
                        // 트랜잭션이 없으면 즉시 발송 (방어 로직)
                        sendTask.run();
                        log.info("🚀 트랜잭션이 없어 추첨 알림을 즉시 발송했습니다.");
                }
        }
}