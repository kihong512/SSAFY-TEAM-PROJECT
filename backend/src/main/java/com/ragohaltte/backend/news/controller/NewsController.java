package com.ragohaltte.backend.news.controller;

import com.ragohaltte.backend.news.dto.NewsResponse;
import com.ragohaltte.backend.news.service.NewsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/news")
@RequiredArgsConstructor
@Tag(name = "News API", description = "뉴스 조회 API")
public class NewsController {

    private final NewsService newsService;

    @GetMapping("/recent")
    @Operation(summary = "최근 뉴스 조회", description = "게임 현재 날짜 기준 최근 N일간의 뉴스를 조회합니다")
    public ResponseEntity<List<NewsResponse>> getRecentNews(
            @RequestParam(defaultValue = "7") int days
    ) {
        List<NewsResponse> news = newsService.getRecentNews(days);
        return ResponseEntity.ok(news);
    }
}
