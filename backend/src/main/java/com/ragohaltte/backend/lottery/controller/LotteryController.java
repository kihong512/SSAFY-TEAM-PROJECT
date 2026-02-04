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
@Tag(name = "Lottery API", description = "5/30 즉석 복권 구매 및 당첨 확인 API")
public class LotteryController {

    private final LotteryService lotteryService;
    private final UserRepository userRepository;

    @PostMapping("/buy")
    @Operation(summary = "로또 5/30 구매 (번호 지정)", description = "1~30 사이의 번호 5개를 선택하여 구매합니다.")
    public ResponseEntity<LotteryBuyResponse> buyLottery(@Valid @RequestBody LotteryBuyRequest request) {
        Long userId = getCurrentUserId();
        LotteryBuyResponse response = lotteryService.buyTickets(userId, request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/my-tickets")
    @Operation(summary = "내 로또 구매 내역 조회", description = "사용자의 복권 구매 내역을 조회합니다.")
    public ResponseEntity<LotteryMyTicketsResponse> getMyTickets() {
        Long userId = getCurrentUserId();
        LotteryMyTicketsResponse response = lotteryService.getMyTickets(userId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/claim")
    @Operation(summary = "당첨금 수령", description = "미수령 당첨금을 일괄 수령합니다. 수령 후 총 자산이 업데이트됩니다.")
    public ResponseEntity<LotteryClaimResponse> claimPrizes() {
        Long userId = getCurrentUserId();
        LotteryClaimResponse response = lotteryService.claimPrizes(userId);
        return ResponseEntity.ok(response);
    }



    // Helper
    private Long getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication.getName() == null) {
            throw new IllegalStateException("Authentication info missing.");
        }
        String identifier = authentication.getName();
        User user = userRepository.findByGuestIdentifier(identifier)
                .orElseGet(() -> userRepository.findByLoginId(identifier)
                        .orElseThrow(() -> new IllegalArgumentException("User not found: " + identifier)));
        return user.getId();
    }
}
