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
            List<RankingResponse> rankings = rankingService.getAllRankings();
            messagingTemplate.convertAndSend("/topic/rankings", rankings);
            // log.debug("Broadcasted {} rankings", rankings.size()); // Uncomment for excessive debugging
        } catch (Exception e) {
            log.error("Failed to broadcast rankings", e);
        }
    }
}
