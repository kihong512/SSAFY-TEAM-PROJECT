package com.ragohaltte.backend.trade.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class TradeResponse {
    private Long assetId;
    private String assetName;
    private int quantity;
    private BigDecimal price;
    private BigDecimal totalAmount;
    private BigDecimal balanceAfter;
    private String message;
}
