package com.ragohaltte.backend.holding.controller;

import com.ragohaltte.backend.common.security.CustomUserDetails;
import com.ragohaltte.backend.holding.dto.HoldingResponse;
import com.ragohaltte.backend.holding.service.HoldingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/holdings")
@RequiredArgsConstructor
@Tag(name = "Holding API", description = "보유 주식 조회 API")
public class HoldingController {

    private final HoldingService holdingService;

    @GetMapping("/me")
    @Operation(summary = "내 보유 주식 조회", description = "현재 로그인한 사용자의 보유 주식 목록을 조회합니다.")
    public ResponseEntity<List<HoldingResponse>> getMyHoldings(@AuthenticationPrincipal CustomUserDetails userDetails) {
        return ResponseEntity.ok(holdingService.getMyHoldings(userDetails));
    }
}
