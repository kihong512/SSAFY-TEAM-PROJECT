package com.ragohaltte.backend.snapshot.controller;

import com.ragohaltte.backend.common.security.CustomUserDetails;
import com.ragohaltte.backend.snapshot.dto.SnapshotResponse;
import com.ragohaltte.backend.snapshot.service.SnapshotService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/snapshots")
@RequiredArgsConstructor
@Tag(name = "Snapshot API", description = "사용자 자산 스냅샷 조회 API (월별 ROI, 랭킹 히스토리)")
public class SnapshotController {

    private final SnapshotService snapshotService;

    @GetMapping("/me")
    @Operation(summary = "내 스냅샷 조회", description = "현재 로그인한 사용자의 월별 자산 스냅샷을 조회합니다 (최근 12개월)")
    public ResponseEntity<Map<String, Object>> getMySnapshots(@AuthenticationPrincipal CustomUserDetails userDetails) {
        List<SnapshotResponse> snapshots = snapshotService.getMySnapshots(userDetails);
        
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", Map.of("snapshots", snapshots));
        
        return ResponseEntity.ok(response);
    }
    
    @GetMapping("/debug/stats")
    @Operation(summary = "[디버그] 스냅샷 통계", description = "전체 스냅샷 통계 정보 (월별 개수, 최근 생성일)")
    public ResponseEntity<Map<String, Object>> getSnapshotStats() {
        Map<String, Object> stats = snapshotService.getSnapshotStats();
        return ResponseEntity.ok(stats);
    }
}
