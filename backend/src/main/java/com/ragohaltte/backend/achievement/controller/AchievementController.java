package com.ragohaltte.backend.achievement.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/achievements")
@RequiredArgsConstructor
@Tag(name = "Achievement API", description = "업적 조회 및 보상 API")
public class AchievementController {

    // private final AchievementService achievementService;

    @GetMapping
    @Operation(summary = "업적 목록 조회", description = "사용자의 업적 목록 및 달성 현황을 조회합니다.")
    public ResponseEntity<?> getAchievements(
            @RequestParam(required = false, defaultValue = "ALL") String status
    ) {
        return ResponseEntity.ok("TODO: 업적 목록 반환");
    }

    @PostMapping("/{achievementId}/claim")
    @Operation(summary = "업적 보상 수령", description = "달성한 업적의 보상을 수령합니다.")
    public ResponseEntity<?> claimReward(@PathVariable String achievementId) {
        return ResponseEntity.ok("TODO: 보상 수령 처리");
    }
}
