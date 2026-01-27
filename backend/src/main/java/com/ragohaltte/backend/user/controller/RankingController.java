package com.ragohaltte.backend.user.controller;

import com.ragohaltte.backend.user.dto.RankingResponse;
import com.ragohaltte.backend.user.service.RankingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/rankings")
@RequiredArgsConstructor
@Tag(name = "Ranking API", description = "사용자 랭킹 관련 API")
public class RankingController {

    private final RankingService rankingService;

    @GetMapping
    @Operation(summary = "전체 랭킹 조회", description = "ROI(수익률) 기준으로 정렬된 전체 사용자 랭킹을 조회합니다.")
    public ResponseEntity<List<RankingResponse>> getRankings() {
        return ResponseEntity.ok(rankingService.getAllRankings());
    }
}
