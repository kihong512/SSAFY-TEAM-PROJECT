package com.ragohaltte.backend.news.dto;

import com.ragohaltte.backend.news.entity.News;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NewsResponse {
    private Long newsId;
    private String title;

    @com.fasterxml.jackson.annotation.JsonFormat(shape = com.fasterxml.jackson.annotation.JsonFormat.Shape.STRING, pattern = "yyyy-MM-dd")
    private LocalDate marketDate;
    private Long assetId;
    private String assetName;
    private String sector;

    public static NewsResponse from(News news) {
        return NewsResponse.builder()
                .newsId(news.getId())
                .title(news.getTitle())
                .marketDate(news.getMarketDate())
                .assetId(news.getAsset() != null ? news.getAsset().getId() : null)
                .assetName(news.getAsset() != null ? news.getAsset().getName() : null)
                .sector(news.getAsset() != null ? news.getAsset().getSector() : null)
                .build();
    }
}
