package com.ragohaltte.backend.lottery.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/lottery")
@RequiredArgsConstructor
@Tag(name = "Lottery API", description = "복권 구매 및 조회 API")
public class LotteryController {

    // private final LotteryService lotteryService;

    @PostMapping("/buy")
    @Operation(summary = "복권 구매", description = "복권 티켓을 구매합니다 (100장 모이면 자동 추첨).")
    public ResponseEntity<?> buyLottery(@RequestBody Object request) {
        return ResponseEntity.ok("TODO: 복권 구매 처리");
    }

    @GetMapping("/current")
    @Operation(summary = "현재 복권 라운드 조회", description = "현재 진행 중인 복권 라운드 정보를 조회합니다.")
    public ResponseEntity<?> getCurrentRound() {
        return ResponseEntity.ok("TODO: 현재 라운드 정보 반환");
    }

    @GetMapping("/my-tickets")
    @Operation(summary = "내 복권 티켓 조회", description = "내가 구매한 복권 티켓 목록을 조회합니다.")
    public ResponseEntity<?> getMyTickets(@RequestParam(required = false) Long roundId) {
        return ResponseEntity.ok("TODO: 내 티켓 목록 반환");
    }

    @GetMapping("/result/{roundId}")
    @Operation(summary = "복권 추첨 결과 조회", description = "특정 라운드의 추첨 결과를 조회합니다.")
    public ResponseEntity<?> getLotteryResult(@PathVariable Long roundId) {
        return ResponseEntity.ok("TODO: 추첨 결과 반환");
    }

    @GetMapping("/history")
    @Operation(summary = "복권 당첨 히스토리 조회", description = "과거 복권 당첨 기록을 조회합니다.")
    public ResponseEntity<?> getLotteryHistory(
            @RequestParam(required = false, defaultValue = "1") Integer page,
            @RequestParam(required = false, defaultValue = "10") Integer limit
    ) {
        return ResponseEntity.ok("TODO: 당첨 히스토리 반환");
    }
}
