package com.ragohaltte.backend.clicker.scheduler;

import com.ragohaltte.backend.clicker.service.ClickerService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ClickerScheduler {

    private final ClickerService clickerService;

    // 1분마다 Redis 버퍼 -> DB 동기화
    @Scheduled(fixedDelay = 60000)
    public void flushClickerData() {
        clickerService.flushToDatabase();
    }
}
