package com.ragohaltte.backend.trade.dto;

import com.ragohaltte.backend.trade.entity.Trade;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
@Builder
public class TradeHistoryResponse {
    private Long id;
    private String assetName;
    private String type; // "BUY" or "SELL"
    private BigDecimal price;
    private BigDecimal quantity;
    private BigDecimal totalAmount;
    private BigDecimal balanceAfter;
    private String createdAt;
    
    public static TradeHistoryResponse from(Trade trade) {
        return TradeHistoryResponse.builder()
                .id(trade.getId())
                .assetName(trade.getAsset().getName())
                .type(trade.getType().name())
                .price(trade.getPrice())
                .quantity(trade.getQuantity())
                .totalAmount(trade.getPrice().multiply(trade.getQuantity()))
                .balanceAfter(trade.getBalanceAfter())
                .createdAt(trade.getCreatedAt() != null ? trade.getCreatedAt().toString() : "")
                .build();
    }
}
