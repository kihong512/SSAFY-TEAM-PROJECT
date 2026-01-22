package com.ragohaltte.backend.asset.controller;

import com.ragohaltte.backend.asset.dto.AssetDetailResponse;
import com.ragohaltte.backend.asset.dto.AssetResponse;
import com.ragohaltte.backend.asset.service.AssetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/stocks")
@RequiredArgsConstructor
@Tag(name = "Asset API", description = "종목(주식/코인) 조회 및 상세 정보 API")
public class AssetController {

    private final AssetService assetService;

    @GetMapping
    @Operation(summary = "종목 리스트 조회", description = "거래 가능한 종목 목록을 조회합니다.")
    public ResponseEntity<Map<String, Object>> getStocks(
            @RequestParam(required = false, defaultValue = "ALL") String assetType,
            @RequestParam(required = false) String sector,
            @RequestParam(required = false, defaultValue = "name") String sort,
            @RequestParam(required = false, defaultValue = "asc") String order
    ) {
        List<AssetResponse> stocks = assetService.getStocks(assetType, sector, sort, order);
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", Map.of("stocks", stocks));
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{assetId}")
    @Operation(summary = "종목 상세 조회", description = "특정 종목의 상세 정보 및 차트 데이터를 조회합니다.")
    public ResponseEntity<Map<String, Object>> getStockDetail(
            @PathVariable Long assetId,
            @RequestParam(required = false, defaultValue = "1d") String chartInterval,
            @RequestParam(required = false, defaultValue = "100") Integer chartLimit
    ) {
        AssetDetailResponse detail = assetService.getStockDetail(assetId, chartInterval, chartLimit);
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", detail);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{assetId}/price")
    @Operation(summary = "현재 주가 조회 (Polling)", description = "실시간 주가를 조회합니다 (5초 주기 권장).")
    public ResponseEntity<Map<String, Object>> getCurrentPrice(@PathVariable Long assetId) {
        Map<String, Object> priceData = assetService.getCurrentPrice(assetId);
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", priceData);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/new-listings")
    @Operation(summary = "신규 상장 종목 조회", description = "최근 상장된 종목 목록을 조회합니다.")
    public ResponseEntity<Map<String, Object>> getNewListings(@RequestParam(required = false, defaultValue = "7") Integer days) {
        List<AssetResponse> newListings = assetService.getNewListings(days);
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", Map.of("newListings", newListings));
        return ResponseEntity.ok(response);
    }
}
