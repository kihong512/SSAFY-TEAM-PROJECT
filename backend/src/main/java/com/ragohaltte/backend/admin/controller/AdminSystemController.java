package com.ragohaltte.backend.admin.controller;

import com.ragohaltte.backend.admin.dto.SystemSettingsRequest;
import com.ragohaltte.backend.common.service.GameStateService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/system")
@RequiredArgsConstructor
public class AdminSystemController {

    private final GameStateService gameStateService;

    @GetMapping("/settings")
    public ResponseEntity<SystemSettingsRequest> getSettings() {
        SystemSettingsRequest response = new SystemSettingsRequest();
        response.setInitialCapital(gameStateService.getInitialCapital());
        response.setLotteryTicketPrice(gameStateService.getLotteryTicketPrice());
        response.setScheduledLotteryTicketPrice(gameStateService.getScheduledLotteryTicketPrice());
        response.setScheduledLotteryRound(gameStateService.getScheduledLotteryRound());
        response.setNoticeEnabled(gameStateService.isNoticeEnabled());
        return ResponseEntity.ok(response);
    }

    @PutMapping("/settings")
    public ResponseEntity<String> updateSettings(@RequestBody SystemSettingsRequest request) {
        if (request.getScheduledLotteryTicketPrice() != null && request.getScheduledLotteryRound() != null) {
            gameStateService.scheduleLotteryPriceChange(request.getScheduledLotteryTicketPrice(),
                    request.getScheduledLotteryRound());
        }
        gameStateService.updateSettings(request.getInitialCapital(), request.getLotteryTicketPrice());

        if (request.getNoticeEnabled() != null) {
            gameStateService.setNoticeEnabled(request.getNoticeEnabled());
        }

        return ResponseEntity.ok("System settings updated successfully");
    }
}
