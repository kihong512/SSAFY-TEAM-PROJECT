package com.ragohaltte.backend.snapshot.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@AllArgsConstructor
public class SnapshotResponse {
    private String month;           // "2023-05"
    private BigDecimal cashBalance;
    private BigDecimal stockValue;
    private BigDecimal totalAssets;
    private BigDecimal profitRate;  // ROI %
    private Integer rank;
}
