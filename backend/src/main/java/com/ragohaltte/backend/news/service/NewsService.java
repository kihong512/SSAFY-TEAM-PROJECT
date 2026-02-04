package com.ragohaltte.backend.news.service;

import com.ragohaltte.backend.news.dto.NewsResponse;
import com.ragohaltte.backend.news.entity.News;
import com.ragohaltte.backend.news.repository.NewsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NewsService {

    private final NewsRepository newsRepository;
    private final RedisTemplate<String, Object> redisTemplate;
    private final com.ragohaltte.backend.common.service.GameStateService gameStateService;

    private static final String GAME_DATE_KEY = "GAME:CURRENT_DATE";

    public List<NewsResponse> getRecentNews(Integer days) {
        // Get current game date from Redis
        Object dateObj = redisTemplate.opsForValue().get(GAME_DATE_KEY);
        LocalDate currentDate = (dateObj != null)
                ? LocalDate.parse(dateObj.toString())
                : gameStateService.getStartDate();

        // Calculate start date (N days before current game date)
        LocalDate startDate = currentDate.minusDays(days);

        // Fetch news between startDate and currentDate
        List<News> newsList = newsRepository.findByMarketDateBetween(startDate, currentDate);

        // Convert to DTO
        return newsList.stream()
                .map(NewsResponse::from)
                .collect(Collectors.toList());
    }
}
