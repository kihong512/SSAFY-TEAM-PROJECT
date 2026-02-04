package com.ragohaltte.backend.admin.controller;

import com.ragohaltte.backend.admin.service.AdminService;
import com.ragohaltte.backend.user.dto.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Tag(name = "Admin API", description = "관리자 전용 기능 (게임 제어, 유저 관리)")
public class AdminController {

    private final com.ragohaltte.backend.common.scheduler.GameScheduler gameScheduler;
    private final com.ragohaltte.backend.common.service.GameStateService gameStateService; // Injected
    private final AdminService adminService; // Keep for user management

    // --- Game Control ---
    @PostMapping("/game/start")
    @Operation(summary = "게임 시작", description = "주식 시장 시뮬레이션을 시작(재개)합니다.")
    public ResponseEntity<?> startGame() {
        gameScheduler.startGame();
        return ResponseEntity.ok("Game Started");
    }

    @PostMapping("/game/stop")
    @Operation(summary = "게임 중지", description = "주식 시장 시뮬레이션을 일시 중지합니다.")
    public ResponseEntity<?> stopGame() {
        gameScheduler.stopGame();
        return ResponseEntity.ok("Game Stopped");
    }

    @PostMapping("/game/resume")
    @Operation(summary = "게임 재개", description = "중지된 게임을 다시 시작합니다 (Start와 동일).")
    public ResponseEntity<?> resumeGame() {
        gameScheduler.startGame();
        return ResponseEntity.ok("Game Resumed");
    }

    @GetMapping("/game/status")
    @Operation(summary = "게임 상태 조회", description = "현재 게임 진행 여부와 날짜 정보를 조회합니다.")
    public ResponseEntity<Map<String, Object>> getGameStatus() {
        return ResponseEntity.ok(gameScheduler.getStatus());
    }

    @PutMapping("/game/auto-stop")
    @Operation(summary = "자동 중지 날짜 변경", description = "게임이 자동으로 멈출 날짜를 설정합니다.")
    public ResponseEntity<?> setAutoStopDate(@RequestBody Map<String, String> request) {
        String dateStr = request.get("date");
        if (dateStr == null) return ResponseEntity.badRequest().body("Date is required");
        
        try {
            LocalDate date = LocalDate.parse(dateStr);
            gameScheduler.setAutoStopDate(date);
            return ResponseEntity.ok("Auto Stop Date set to " + date);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Invalid Date Format");
        }
    }

    @PutMapping("/game/date")
    @Operation(summary = "게임 날짜 변경", description = "게임의 현재 날짜를 강제로 변경합니다.")
    public ResponseEntity<?> setGameDate(@RequestBody Map<String, String> request) {
        String dateStr = request.get("date");
        if (dateStr == null) return ResponseEntity.badRequest().body("Date is required");
        
        try {
            LocalDate date = LocalDate.parse(dateStr);
            gameScheduler.setGameDate(date);
            return ResponseEntity.ok("Game Date set to " + date);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Invalid Date Format");
        }
    }

    @PutMapping("/game/speed")
    @Operation(summary = "게임 속도 변경", description = "게임의 진행 속도(초 단위)를 변경합니다.")
    public ResponseEntity<?> setGameSpeed(@RequestBody Map<String, Integer> request) {
        Integer speed = request.get("speed");
        if (speed == null || speed <= 0) {
            return ResponseEntity.badRequest().body("Speed must be a positive integer");
        }
        
        gameScheduler.setGameSpeed(speed);
        return ResponseEntity.ok("Game Speed set to " + speed + " seconds");
    }

    @PutMapping("/game/settings")
    @Operation(summary = "게임 설정 변경 (초기 자금, 복권 가격)", description = "초기 자금과 복권 가격을 변경합니다.")
    public ResponseEntity<?> updateGameSettings(@RequestBody Map<String, java.math.BigDecimal> request) {
        java.math.BigDecimal initialCapital = request.get("initialCapital");
        java.math.BigDecimal ticketPrice = request.get("ticketPrice");

        if (initialCapital == null && ticketPrice == null) {
            return ResponseEntity.badRequest().body("At least one setting (initialCapital or ticketPrice) must be provided");
        }

        gameStateService.updateSettings(initialCapital, ticketPrice);

        return ResponseEntity.ok(Map.of(
            "message", "Game Settings Updated",
            "initialCapital", initialCapital != null ? initialCapital : "Unchanged",
            "ticketPrice", ticketPrice != null ? ticketPrice : "Unchanged"
        ));
    }

    // --- User Management ---
    @GetMapping("/users")
    @Operation(summary = "사용자 목록 조회", description = "전체 사용자 목록을 조회합니다.")
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        // Use AdminService for user management (assuming it handles UserRepository)
        return ResponseEntity.ok(adminService.getAllUsers());
    }

    @GetMapping("/users/{userId}")
    @Operation(summary = "사용자 상세 조회", description = "특정 사용자의 정보를 조회합니다.")
    public ResponseEntity<UserResponse> getUser(@PathVariable Long userId) {
        return ResponseEntity.ok(adminService.getUser(userId));
    }

    @PostMapping("/users/{userId}/ban")
    @Operation(summary = "사용자 정지 (Ban) - 레거시", description = "특정 사용자를 정지 처리합니다 (Soft Delete와 동일).")
    public ResponseEntity<?> banUser(@PathVariable Long userId) {
        adminService.banUser(userId);
        return ResponseEntity.ok("User Banned");
    }

    @DeleteMapping("/users/{userId}/soft")
    @Operation(summary = "사용자 소프트 삭제 (비활성화)", description = "계정을 비활성화합니다 (복구 가능, 데이터 유지).")
    public ResponseEntity<?> softDeleteUser(@PathVariable Long userId) {
        adminService.softDeleteUser(userId);
        return ResponseEntity.ok("User Soft Deleted (Deactivated)");
    }

    @DeleteMapping("/users/{userId}/hard")
    @Operation(summary = "사용자 하드 삭제 (영구 삭제)", description = "계정과 관련 데이터를 완전히 삭제합니다 (복구 불가).")
    public ResponseEntity<?> hardDeleteUser(@PathVariable Long userId) {
        adminService.hardDeleteUser(userId);
        return ResponseEntity.ok("User Hard Deleted (Permanently Removed)");
    }
}
