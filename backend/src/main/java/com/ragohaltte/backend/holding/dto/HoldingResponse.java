package com.ragohaltte.backend.holding.dto;

import com.ragohaltte.backend.holding.entity.Holding;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Getter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class HoldingResponse {
    private Long assetId;
    private String assetCode;
    private String assetName;
    private BigDecimal quantity;
    private BigDecimal averagePrice;
    private BigDecimal currentPrice;
    private BigDecimal totalValue;
    private BigDecimal profitLoss;
    private Double profitLossRate;

    public static HoldingResponse from(Holding holding, BigDecimal currentPrice) {
        BigDecimal totalValue = currentPrice.multiply(holding.getQuantity());
        BigDecimal totalCost = holding.getAveragePrice().multiply(holding.getQuantity());
        BigDecimal profitLoss = totalValue.subtract(totalCost);
        
        Double profitLossRate = 0.0;
        if (totalCost.compareTo(BigDecimal.ZERO) > 0) {
            profitLossRate = profitLoss.divide(totalCost, 4, java.math.RoundingMode.HALF_UP).doubleValue() * 100;
        }

        return HoldingResponse.builder()
                .assetId(holding.getId().getAssetId())
                .assetCode(holding.getAsset().getCode())
                .assetName(holding.getAsset().getName())
                .quantity(holding.getQuantity())
                .averagePrice(holding.getAveragePrice())
                .currentPrice(currentPrice)
                .totalValue(totalValue)
                .profitLoss(profitLoss)
                .profitLossRate(profitLossRate)
                .build();
    }
}
