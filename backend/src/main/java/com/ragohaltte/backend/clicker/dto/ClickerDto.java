package com.ragohaltte.backend.clicker.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

public class ClickerDto {

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SyncRequest {
        private int clickCount;
        private long timestamp;
    }

    @Getter
    @Builder
    @AllArgsConstructor
    public static class SyncResponse {
        private long addedMoney;
        private long totalMoney;
        private int currentLevel;
        private long totalClicks; // [NEW] 누적 클릭 수 (Progress 계산용)
        private long nextLevelThreshold;
        private java.math.BigDecimal userBalance; // [NEW] 현재 유저의 실제 총 자산 (Glitch Fix)
    }
}
