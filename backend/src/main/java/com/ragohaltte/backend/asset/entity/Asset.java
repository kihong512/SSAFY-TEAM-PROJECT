package com.ragohaltte.backend.asset.entity;

import com.ragohaltte.backend.asset.enums.AssetType;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "assets")
public class Asset {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AssetType assetType;

    @Column(unique = true, nullable = false, length = 20)
    private String code; // 005930, KRW-BTC

    @Column(nullable = false, length = 100)
    private String name;

    private String sector;
    
    private String logoUrl; // Added logoUrl

    @Column(columnDefinition = "TEXT")
    private String description;

    private LocalDate listingDate;
}
