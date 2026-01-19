package com.ragohaltte.backend.broadcast.controller;

import com.ragohaltte.backend.broadcast.dto.request.StartBroadcastRequest;
import com.ragohaltte.backend.broadcast.dto.request.StopBroadcastRequest;
import com.ragohaltte.backend.broadcast.dto.response.BroadcastInfoResponse;
import com.ragohaltte.backend.broadcast.dto.response.BroadcastStatusResponse;
import com.ragohaltte.backend.broadcast.dto.response.StartBroadcastResponse;
import com.ragohaltte.backend.broadcast.service.BroadcastService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/stream")
@RequiredArgsConstructor
@CrossOrigin(origins = "*") // 개발 시에만, 배포 시 특정 도메인만 허용
public class BroadcastController {

    private final BroadcastService broadcastService;

    /**
     * 방송 페이지 접속 시 정보 조회
     * GET /api/stream/{nickname}/info?currentUserId=123
     */
    @GetMapping("/{nickname}/info")
    public ResponseEntity<BroadcastInfoResponse> getBroadcastInfo(
            @PathVariable String nickname,
            @RequestParam(required = false) Integer currentUserId) {

        try {
            BroadcastInfoResponse response = broadcastService.getBroadcastInfo(nickname, currentUserId);
            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {
            log.error("❌ 잘못된 요청: {}", e.getMessage());
            return ResponseEntity.badRequest().build();

        } catch (Exception e) {
            log.error("❌ 방송 정보 조회 실패", e);
            return ResponseEntity.status(500).build();
        }
    }

    /**
     * 방송 시작
     * POST /api/stream/start
     * Body: { "userId": 123, "title": "오늘의 주식 분석" }
     */
    @PostMapping("/start")
    public ResponseEntity<StartBroadcastResponse> startBroadcast(
            @RequestBody StartBroadcastRequest request) {

        try {
            StartBroadcastResponse response = broadcastService.startBroadcast(request);
            return ResponseEntity.ok(response);

        } catch (IllegalStateException e) {
            log.error("❌ 방송 시작 실패: {}", e.getMessage());
            return ResponseEntity.status(409).build(); // 409 Conflict (이미 방송 중)

        } catch (IllegalArgumentException e) {
            log.error("❌ 잘못된 요청: {}", e.getMessage());
            return ResponseEntity.badRequest().build();

        } catch (Exception e) {
            log.error("❌ 방송 시작 실패", e);
            return ResponseEntity.status(500).build();
        }
    }

    /**
     * 방송 종료
     * POST /api/stream/stop
     * Body: { "userId": 123, "streamLogId": 456, "totalViewers": 100,
     * "peakViewers": 50 }
     */
    @PostMapping("/stop")
    public ResponseEntity<Void> stopBroadcast(
            @RequestBody StopBroadcastRequest request) {

        try {
            broadcastService.stopBroadcast(request);
            return ResponseEntity.ok().build();

        } catch (IllegalArgumentException e) {
            log.error("❌ 잘못된 요청: {}", e.getMessage());
            return ResponseEntity.badRequest().build();

        } catch (Exception e) {
            log.error("❌ 방송 종료 실패", e);
            return ResponseEntity.status(500).build();
        }
    }

    /**
     * 방송 상태 조회 (간단 버전)
     * GET /api/stream/{nickname}/status
     */
    @GetMapping("/{nickname}/status")
    public ResponseEntity<BroadcastStatusResponse> getBroadcastStatus(
            @PathVariable String nickname) {

        try {
            BroadcastStatusResponse response = broadcastService.getBroadcastStatus(nickname);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("❌ 방송 상태 조회 실패", e);
            return ResponseEntity.status(500).build();
        }
    }

    /**
     * 시청자 입장
     * POST /api/stream/{nickname}/viewer/join
     */
    @PostMapping("/{nickname}/viewer/join")
    public ResponseEntity<Void> viewerJoin(@PathVariable String nickname) {

        try {
            broadcastService.viewerJoin(nickname);
            return ResponseEntity.ok().build();

        } catch (Exception e) {
            log.error("❌ 시청자 입장 처리 실패", e);
            return ResponseEntity.status(500).build();
        }
    }

    /**
     * 시청자 퇴장
     * POST /api/stream/{nickname}/viewer/leave
     */
    @PostMapping("/{nickname}/viewer/leave")
    public ResponseEntity<Void> viewerLeave(@PathVariable String nickname) {

        try {
            broadcastService.viewerLeave(nickname);
            return ResponseEntity.ok().build();

        } catch (Exception e) {
            log.error("❌ 시청자 퇴장 처리 실패", e);
            return ResponseEntity.status(500).build();
        }
    }

    /**
     * 헬스 체크
     * GET /api/stream/health
     */
    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Broadcast service is running ✅");
    }
}