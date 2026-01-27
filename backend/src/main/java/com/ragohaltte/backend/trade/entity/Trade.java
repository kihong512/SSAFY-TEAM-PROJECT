package com.ragohaltte.backend.trade.entity;

import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.common.entity.BaseTimeEntity;
import com.ragohaltte.backend.trade.enums.TradeType;
import com.ragohaltte.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "trades")
public class Trade extends BaseTimeEntity {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "asset_id")
    private Asset asset;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TradeType type; // BUY, SELL

    @Column(nullable = false, precision = 20, scale = 2)
    private BigDecimal price;

    @Column(nullable = false, precision = 20, scale = 8)
    private BigDecimal quantity;

    @Column(precision = 20, scale = 2)
    private BigDecimal fee;

    @Column(precision = 20, scale = 2)
    private BigDecimal balanceAfter;
    
    @lombok.Builder
    public Trade(User user, Asset asset, TradeType type, 
                 BigDecimal price, BigDecimal quantity, 
                 BigDecimal fee, BigDecimal balanceAfter) {
        this.user = user;
        this.asset = asset;
        this.type = type;
        this.price = price;
        this.quantity = quantity;
        this.fee = fee;
        this.balanceAfter = balanceAfter;
    }
}
