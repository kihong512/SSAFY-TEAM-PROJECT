package com.ragohaltte.backend.news.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@AllArgsConstructor
public class NewsResponse {
    private Long id;
    private Long assetId;
    private String assetName;
    private String title;
    private BigDecimal fluctuationRate;
    private LocalDate marketDate;
}
