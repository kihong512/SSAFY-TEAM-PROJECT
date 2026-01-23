package com.ragohaltte.backend.holding.entity;

import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.common.entity.BaseTimeEntity;
import com.ragohaltte.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Entity
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@IdClass(HoldingId.class)
@Table(name = "holdings")
public class Holding extends BaseTimeEntity {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Id
    @Column(name = "asset_id")
    private Long assetId;

    @MapsId("userId")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @MapsId("assetId")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "asset_id")
    private Asset asset;

    @Column(precision = 19, scale = 4)
    private BigDecimal quantity;

    @Column(name = "average_price", precision = 19, scale = 4)
    private BigDecimal averagePrice;

    public void updateHolding(BigDecimal quantity, BigDecimal averagePrice) {
        this.quantity = quantity;
        this.averagePrice = averagePrice;
    }

    public void updateQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }

    public void updateAveragePrice(BigDecimal averagePrice) {
        this.averagePrice = averagePrice;
    }
}
