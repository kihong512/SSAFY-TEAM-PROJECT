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
        private final org.springframework.messaging.simp.SimpMessagingTemplate messagingTemplate; // WebSocket 추가

        private final Random random = new Random();

        @Override
        @Transactional
        public LotteryBuyResponse buyTickets(Long userId, LotteryBuyRequest request) {
                // 1. 사용자 조회
                User user = userRepository.findById(userId)
                                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

                // 2. 현재 활성 라운드 조회 (없으면 생성) - 비관적 락 사용
                log.info("🔍 [DEBUG] 구매 시작: 사용자 ID={}", userId);
                LotteryRound currentRound = getOrCreateActiveRoundWithLock();
                log.info("🔍 [DEBUG] 현재 라운드 조회 완료: {}회차", currentRound.getRoundNumber());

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
                        currentRound.getTickets().add(ticket); // [중요] 양방향 관계 유지 (OrphanRemoval 방지)
                        currentRound.increaseSequence();
                        currentRound.addToPool(currentRound.getUnitPrice());
                }

                // 변경된 라운드 정보 명시적 저장 및 반영 (판매량 업데이트)
                lotteryRoundRepository.saveAndFlush(currentRound);
                log.info("✅ 라운드 정보 업데이트 및 FLUSH 완료: {}회차, 판매량={}", currentRound.getRoundNumber(),
                                currentRound.getCurrentSequence());

                // 7. 구매 로그 저장
                savePurchaseLog(user, currentRound, request.getTicketCount(), totalCost);

                // 8. WebSocket 브로드캐스트 - 티켓 구매 알림
                broadcastTicketUpdate(currentRound);

                // 9. 100장 달성 시 추첨
                boolean drawingTriggered = false;
                LotteryBuyResponse.DrawingResult drawingResult = null;

                if (currentRound.getCurrentSequence() >= currentRound.getTargetSequence()) {
                        drawingResult = performDrawing(currentRound, userId);
                        drawingTriggered = true;
                }

                // 10. 응답 생성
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

                return LotteryCurrentResponse.builder()
                                .roundNumber(currentRound.getRoundNumber())
                                .soldTickets((int) totalRoundTicketsAllUsers) // 엔티티 필드가 아닌, 방금 조회한 확실한 값을 사용
                                .totalTickets(currentRound.getTargetSequence())
                                // 잔여량도 조회한 확실한 값으로 계산
                                .ticketsRemaining(currentRound.getTargetSequence() - (int) totalRoundTicketsAllUsers)
                                .currentPool(currentRound.getTotalPool())
                                .prizeAmount(currentRound.getPrizeAmount())
                                .ticketPrice(currentRound.getUnitPrice())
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
                log.info("💰 구매 검증: 사용자={}, 잔액={}, 필요금액={}, 티켓수={}",
                                user.getNickname(), user.getTotalBalance(), totalCost, ticketCount);

                if (user.getTotalBalance().compareTo(totalCost) < 0) {
                        log.error("❌ 잔액 부족: 사용자 잔액={}, 필요 금액={}", user.getTotalBalance(), totalCost);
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
        public LotteryParticipantsResponse getParticipants() {
                // 현재 활성 라운드 조회
                LotteryRound currentRound = getOrCreateActiveRound();

                log.info("🔍 [DEBUG] getParticipants - Current Round: {}", currentRound.getRoundNumber());

                // 현재 라운드의 모든 티켓 조회
                List<LotteryTicket> allTickets = lotteryTicketRepository
                                .findByRoundNumberOrderByCreatedAtAsc(currentRound.getRoundNumber());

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
                // 내가 참가한 모든 라운드 번호 조회
                List<Integer> myRoundNumbers = lotteryTicketRepository
                                .findDistinctRoundNumbersByUserId(userId);

                // 각 라운드별 참가 정보 생성
                List<LotteryMyParticipationsResponse.MyParticipation> participations = myRoundNumbers.stream()
                                .map(roundNumber -> {
                                        // 라운드 정보 조회
                                        LotteryRound round = lotteryRoundRepository.findByRoundNumber(roundNumber)
                                                        .orElseThrow();

                                        // 내 티켓 조회
                                        List<LotteryTicket> myTickets = lotteryTicketRepository
                                                        .findByUserIdAndRoundNumber(userId, roundNumber);

                                        // 첫 구매 시간
                                        java.time.LocalDateTime participatedAt = myTickets.stream()
                                                        .map(LotteryTicket::getCreatedAt)
                                                        .min(java.time.LocalDateTime::compareTo)
                                                        .orElse(null);

                                        // 당첨 여부
                                        boolean isWinner = round.getWinnerUserId() != null
                                                        && round.getWinnerUserId().equals(userId);

                                        // 라운드 상태
                                        String status = round.isFinished() ? "ENDED" : "ACTIVE";

                                        return LotteryMyParticipationsResponse.MyParticipation.builder()
                                                        .roundNumber(roundNumber)
                                                        .title(roundNumber + "회차 추첨")
                                                        .ticketCount(myTickets.size())
                                                        .participatedAt(participatedAt)
                                                        .isWinner(isWinner)
                                                        .status(status)
                                                        .build();
                                })
                                .collect(Collectors.toList());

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
                try {
                        java.util.Map<String, Object> message = new java.util.HashMap<>();
                        message.put("type", "DRAWING_COMPLETED");
                        message.put("roundNumber", round.getRoundNumber());
                        message.put("winningTicketNumber", winningTicket.getTicketNumber());
                        message.put("winnerNickname", maskNickname(winner.getNickname()));
                        message.put("prizeAmount", round.getPrizeAmount());
                        message.put("ticketPrice", round.getUnitPrice()); // 실시간 가격 반영

                        messagingTemplate.convertAndSend("/topic/lottery/updates", message);
                        log.info("📡 WebSocket 브로드캐스트: 추첨 완료 ({}회차, 당첨자: {})",
                                        round.getRoundNumber(), winner.getNickname());
                } catch (Exception e) {
                        log.error("WebSocket 브로드캐스트 실패: {}", e.getMessage());
                }
        }
}