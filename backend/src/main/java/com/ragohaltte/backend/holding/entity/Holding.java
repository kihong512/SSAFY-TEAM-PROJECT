package com.ragohaltte.backend.holding.entity;

import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.common.entity.BaseTimeEntity;
import com.ragohaltte.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "holdings")
public class Holding extends BaseTimeEntity {

    @EmbeddedId
    private HoldingId id;

    @MapsId("userId")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @MapsId("assetId")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "asset_id")
    private Asset asset;

    // Coins can have decimal quantities, scale 8
    @Column(precision = 20, scale = 8, nullable = false)
    private BigDecimal quantity;

    @Column(precision = 20, scale = 2)
    private BigDecimal avgBuyPrice;

    @Column(precision = 20, scale = 2)
    private BigDecimal totalInvestment;

    public void addHolding(BigDecimal addQuantity, BigDecimal currentPrice) {
        BigDecimal addAmount = currentPrice.multiply(addQuantity);
        if (this.totalInvestment == null) this.totalInvestment = BigDecimal.ZERO;
        this.totalInvestment = this.totalInvestment.add(addAmount);
        
        if (this.quantity == null) this.quantity = BigDecimal.ZERO;
        this.quantity = this.quantity.add(addQuantity);
        
        // Avg Price = Total Investment / Quantity
        if (this.quantity.compareTo(BigDecimal.ZERO) > 0) {
            this.avgBuyPrice = this.totalInvestment.divide(this.quantity, 2, RoundingMode.HALF_UP);
        }
    }
}
