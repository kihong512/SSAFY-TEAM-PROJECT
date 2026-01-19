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
@Table(name = "price_history")
public class PriceHistory {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "asset_id")
    private Asset asset;

    // OHLC Data
    @Column(nullable = false, precision = 20, scale = 2)
    private BigDecimal openPrice;

    @Column(nullable = false, precision = 20, scale = 2)
    private BigDecimal highPrice;

    @Column(nullable = false, precision = 20, scale = 2)
    private BigDecimal lowPrice;

    @Column(nullable = false, precision = 20, scale = 2)
    private BigDecimal closePrice;
    
    @Column(precision = 20, scale = 2)
    private BigDecimal volume;

    @Column(nullable = false)
    private LocalDateTime recordedAt;

    @Column(nullable = false)
    private LocalDate marketDate;
}
