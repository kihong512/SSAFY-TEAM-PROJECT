package com.ragohaltte.backend.lottery.controller;

import com.ragohaltte.backend.lottery.dto.request.LotteryBuyRequest;
import com.ragohaltte.backend.lottery.dto.response.*;
import com.ragohaltte.backend.lottery.service.LotteryService;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/lottery")
@RequiredArgsConstructor
@Tag(name = "Lottery API", description = "복권 구매 및 조회 API")
public class LotteryController {

    private final LotteryService lotteryService;
    private final UserRepository userRepository;

    @PostMapping("/buy-tickets")
    @Operation(summary = "복권 구매", description = "복권 티켓을 구매합니다 (100장 모이면 자동 추첨).")
    public ResponseEntity<LotteryBuyResponse> buyLottery(@Valid @RequestBody LotteryBuyRequest request) {
        Long userId = getCurrentUserId();
        LotteryBuyResponse response = lotteryService.buyTickets(userId, request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/current")
    @Operation(summary = "현재 복권 라운드 조회", description = "현재 진행 중인 복권 라운드 정보를 조회합니다.")
    public ResponseEntity<LotteryCurrentResponse> getCurrentRound() {
        LotteryCurrentResponse response = lotteryService.getCurrentRound();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/my-tickets")
    @Operation(summary = "내 복권 티켓 조회", description = "현재 라운드에서 내가 구매한 복권 티켓 목록을 조회합니다.")
    public ResponseEntity<LotteryMyTicketsResponse> getMyTickets() {
        Long userId = getCurrentUserId();
        LotteryMyTicketsResponse response = lotteryService.getMyTickets(userId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/result/{roundId}")
    @Operation(summary = "복권 추첨 결과 조회", description = "특정 라운드의 추첨 결과를 조회합니다.")
    public ResponseEntity<LotteryResultResponse> getLotteryResult(@PathVariable Integer roundId) {
        Long userId = getCurrentUserId();
        LotteryResultResponse response = lotteryService.getRoundResult(userId, roundId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/history")
    @Operation(summary = "복권 당첨 히스토리 조회", description = "과거 복권 당첨 기록을 조회합니다.")
    public ResponseEntity<LotteryHistoryResponse> getLotteryHistory() {
        LotteryHistoryResponse response = lotteryService.getHistory();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/unclaimed-prizes")
    @Operation(summary = "미수령 당첨금 조회", description = "내가 당첨되었지만 아직 수령하지 않은 당첨금 목록을 조회합니다.")
    public ResponseEntity<LotteryUnclaimedPrizesResponse> getUnclaimedPrizes() {
        Long userId = getCurrentUserId();
        LotteryUnclaimedPrizesResponse response = lotteryService.getUnclaimedPrizes(userId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/claim")
    @Operation(summary = "당첨금 수령", description = "미수령 당첨금을 모두 수령합니다.")
    public ResponseEntity<LotteryClaimResponse> claimPrizes() {
        Long userId = getCurrentUserId();
        LotteryClaimResponse response = lotteryService.claimPrizes(userId);
        return ResponseEntity.ok(response);
    }

    // ===== 신규 엔드포인트 =====

    @GetMapping("/participants")
    @Operation(summary = "현재 라운드 참가자 목록 조회", description = "현재 진행 중인 라운드의 참가자 목록을 조회합니다.")
    public ResponseEntity<LotteryParticipantsResponse> getParticipants() {
        // [DEBUG] Controller Entry Log
        org.slf4j.LoggerFactory.getLogger(LotteryController.class)
                .info("🔍 [DEBUG] LotteryController.getParticipants() Called");

        LotteryParticipantsResponse response = lotteryService.getParticipants();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/winners")
    @Operation(summary = "최근 당첨자 목록 조회", description = "최근 당첨자 목록을 조회합니다 (기본 10개).")
    public ResponseEntity<LotteryWinnersResponse> getRecentWinners(
            @RequestParam(required = false, defaultValue = "10") Integer limit) {
        LotteryWinnersResponse response = lotteryService.getRecentWinners(limit);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/my-wins")
    @Operation(summary = "내 당첨 내역 조회", description = "내가 당첨된 모든 라운드 내역을 조회합니다 (마이페이지용).")
    public ResponseEntity<LotteryMyWinsResponse> getMyWins() {
        Long userId = getCurrentUserId();
        LotteryMyWinsResponse response = lotteryService.getMyWins(userId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/my-participations")
    @Operation(summary = "내 참가 내역 조회", description = "내가 참가한 모든 라운드 내역을 조회합니다 (마이페이지용).")
    public ResponseEntity<LotteryMyParticipationsResponse> getMyParticipations() {
        Long userId = getCurrentUserId();
        LotteryMyParticipationsResponse response = lotteryService.getMyParticipations(userId);
        return ResponseEntity.ok(response);
    }

    /**
     * SecurityContext에서 현재 사용자 ID를 가져옵니다.
     * 
     * @return 현재 사용자 ID
     * @throws IllegalStateException    인증 정보가 없는 경우
     * @throws IllegalArgumentException 사용자를 찾을 수 없는 경우
     */
    private Long getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || authentication.getName() == null) {
            throw new IllegalStateException("인증 정보가 없습니다.");
        }

        String identifier = authentication.getName();

        // guestIdentifier 또는 loginId로 사용자 조회
        User user = userRepository.findByGuestIdentifier(identifier)
                .orElseGet(() -> userRepository.findByLoginId(identifier)
                        .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다: " + identifier)));

        return user.getId();
    }
}
