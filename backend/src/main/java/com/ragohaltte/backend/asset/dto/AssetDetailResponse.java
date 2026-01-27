package com.ragohaltte.backend.asset.dto;

import com.ragohaltte.backend.news.entity.News;
import com.ragohaltte.backend.price.entity.PriceHistory;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Getter
@Builder
public class AssetDetailResponse {
    private AssetResponse stockInfo;
    private List<ChartDataDto> chartData;
    private List<NewsDto> latestNews;

    @Getter
    @Builder
    public static class ChartDataDto {
        private LocalDate marketDate;
        private BigDecimal price; // Simplified from OHLC

        public static ChartDataDto from(PriceHistory history) {
            return ChartDataDto.builder()
                    .marketDate(history.getMarketDate())
                    .price(history.getPrice())
                    .build();
        }
    }

    @Getter
    @Builder
    public static class NewsDto {
        private Long newsId;
        private String title;
        private BigDecimal fluctuationRate;
        private LocalDate marketDate;

        public static NewsDto from(News news) {
            return NewsDto.builder()
                    .newsId(news.getId())
                    .title(news.getTitle())
                    .fluctuationRate(news.getFluctuationRate())
                    .marketDate(news.getMarketDate())
                    .build();
        }
    }

    public static AssetDetailResponse of(AssetResponse info, List<PriceHistory> history, List<News> news) {
        return AssetDetailResponse.builder()
                .stockInfo(info)
                .chartData(history.stream().map(ChartDataDto::from).collect(Collectors.toList()))
                .latestNews(news.stream().map(NewsDto::from).collect(Collectors.toList()))
                .build();
    }
}
