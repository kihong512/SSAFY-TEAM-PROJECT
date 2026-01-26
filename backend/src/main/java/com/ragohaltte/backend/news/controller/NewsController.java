package com.ragohaltte.backend.news.controller;

import com.ragohaltte.backend.news.dto.NewsResponse;
import com.ragohaltte.backend.news.service.NewsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/news")
@RequiredArgsConstructor
@Tag(name = "News API", description = "뉴스 조회 API")
public class NewsController {

    private final NewsService newsService;

    @GetMapping("/recent")
    @Operation(summary = "최근 뉴스 조회", description = "최근 N일간의 뉴스를 조회합니다.")
    public ResponseEntity<Map<String, Object>> getRecentNews(
            @RequestParam(required = false, defaultValue = "7") Integer days
    ) {
        List<NewsResponse> newsList = newsService.getRecentNews(days);
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", newsList);
        return ResponseEntity.ok(response);
    }
}
