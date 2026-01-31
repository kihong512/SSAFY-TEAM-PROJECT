package com.ragohaltte.backend.price.entity;

import com.ragohaltte.backend.asset.entity.Asset;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "price_history", indexes = {
    @Index(name = "idx_price_history_market_date", columnList = "marketDate"),
    @Index(name = "idx_price_history_asset_id", columnList = "asset_id")
})
public class PriceHistory {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "asset_id")
    private Asset asset;

    @Column(nullable = false, precision = 20, scale = 2)
    private BigDecimal price;



    @Column(name = "asset_name_snapshot", length = 100)
    private String assetNameSnapshot;

    @Column(nullable = false)
    private LocalDate marketDate;

    public PriceHistory(Asset asset, BigDecimal price, LocalDate marketDate) {
        this.asset = asset;
        this.assetNameSnapshot = asset.getName();
        this.price = price;
        this.marketDate = marketDate;
    }
}
