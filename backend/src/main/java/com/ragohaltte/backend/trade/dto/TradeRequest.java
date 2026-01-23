package com.ragohaltte.backend.trade.dto;

import lombok.Data;

@Data
public class TradeRequest {
    private Long assetId;
    private Integer quantity; // Use Integer here for flexibility
    private String type; // "buy" or "sell", optional if endpoint distinguishes
}
