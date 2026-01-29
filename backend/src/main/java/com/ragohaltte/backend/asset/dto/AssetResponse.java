package com.ragohaltte.backend.asset.dto;

import com.ragohaltte.backend.asset.entity.Asset;
import com.ragohaltte.backend.asset.enums.AssetType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AssetResponse {
    private Long assetId;
    private String code;
    private String name;
    private AssetType assetType;
    private String sector;
    private String logoUrl;
    private String description;
    private BigDecimal currentPrice;
    private BigDecimal changeRate;
    private BigDecimal changeAmount;
    private Boolean isNew; // 신규 상장 여부
    
    // Static factory method for convenience
    public static AssetResponse from(Asset asset) {
        return AssetResponse.builder()
                .assetId(asset.getId())
                .code(asset.getCode())
                .name(asset.getName())
                .assetType(asset.getAssetType())
                .sector(asset.getSector())
                .logoUrl(asset.getLogoUrl())
                .description(asset.getDescription())
                // TODO: Set real price/change data when available
                .currentPrice(BigDecimal.ZERO) 
                .changeRate(BigDecimal.ZERO)
                .changeAmount(BigDecimal.ZERO)
                .build();
    }
}
