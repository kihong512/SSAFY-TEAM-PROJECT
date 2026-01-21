package com.ragohaltte.backend.broadcast.scheduler;

import com.ragohaltte.backend.broadcast.service.BroadcastService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 방송 관련 스케줄러
 * - 타임아웃된 방송 자동 종료 (60초마다 체크)
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class BroadcastScheduler {

    private final BroadcastService broadcastService;

    /**
     * 타임아웃된 방송 자동 종료
     * - 60초마다 실행
     * - 마지막 heartbeat로부터 90초 이상 경과한 방송 종료
     */
    @Scheduled(fixedRate = 60_000) // 60초마다 실행
    public void cleanupTimedOutBroadcasts() {
        try {
            broadcastService.cleanupTimedOutBroadcasts();
        } catch (Exception e) {
            log.error("❌ 방송 타임아웃 체크 실패", e);
        }
    }
}
