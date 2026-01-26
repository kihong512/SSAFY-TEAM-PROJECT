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
    
    private static final String GAME_DATE_KEY = "GAME:CURRENT_DATE";
    private static final LocalDate START_DATE = LocalDate.of(2023, 1, 1);

    public List<NewsResponse> getRecentNews(int days) {
        // Get current game date from Redis
        String dateStr = (String) redisTemplate.opsForValue().get(GAME_DATE_KEY);
        LocalDate currentDate = dateStr != null ? LocalDate.parse(dateStr) : START_DATE;
        LocalDate startDate = currentDate.minusDays(days - 1); // Include current date
        
        List<News> newsList = newsRepository.findByMarketDateBetween(startDate, currentDate);
        
        return newsList.stream()
                .map(news -> new NewsResponse(
                        news.getId(),
                        news.getAsset().getId(),
                        news.getAsset().getName(),
                        news.getTitle(),
                        news.getFluctuationRate(),
                        news.getMarketDate()
                ))
                .collect(Collectors.toList());
    }
}
