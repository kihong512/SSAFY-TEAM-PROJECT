package com.ragohaltte.backend.trade.controller;

import com.ragohaltte.backend.common.security.CustomUserDetails;
import com.ragohaltte.backend.trade.dto.TradeRequest;
import com.ragohaltte.backend.trade.service.TradeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/trades")
@RequiredArgsConstructor
@Tag(name = "Trade API", description = "주식 매수/매도 및 거래 내역 API")
public class TradeController {

    private final TradeService tradeService;

    @PostMapping("/buy")
    @Operation(summary = "주식 매수", description = "시장가로 주식을 매수합니다.")
    public ResponseEntity<?> buyStock(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody TradeRequest request
    ) {
        return ResponseEntity.ok(tradeService.buyStock(userDetails, request));
    }

    @PostMapping("/sell")
    @Operation(summary = "주식 매도", description = "시장가로 주식을 매도합니다.")
    public ResponseEntity<?> sellStock(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody TradeRequest request
    ) {
        return ResponseEntity.ok(tradeService.sellStock(userDetails, request));
    }
}
