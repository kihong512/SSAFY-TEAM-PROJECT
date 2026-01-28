package com.ragohaltte.backend.user.scheduler;

import com.ragohaltte.backend.user.dto.RankingResponse;
import com.ragohaltte.backend.user.service.RankingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class RankingScheduler {

    private final RankingService rankingService;
    private final SimpMessagingTemplate messagingTemplate;

    @Scheduled(fixedRate = 3000) // 3 seconds
    public void broadcastRankings() {
        try {
            // 1. 랭킹 브로드캐스팅 (WebSocket)
            List<RankingResponse> rankings = rankingService.getAllRankings();
            messagingTemplate.convertAndSend("/topic/rankings", rankings);

            // 2. 방송 권한 업데이트 (Top 3)
            rankingService.updateUserStreamingPermissions();

        } catch (Exception e) {
            log.error("Failed to broadcast rankings or update permissions", e);
        }
    }
}
