package com.ragohaltte.backend.broadcast.controller;

import com.ragohaltte.backend.broadcast.dto.request.StartBroadcastRequest;
import com.ragohaltte.backend.broadcast.dto.request.StopBroadcastRequest;
import com.ragohaltte.backend.broadcast.dto.response.BroadcastInfoResponse;
import com.ragohaltte.backend.broadcast.dto.response.BroadcastStatusResponse;
import com.ragohaltte.backend.broadcast.dto.response.StartBroadcastResponse;
import com.ragohaltte.backend.broadcast.service.BroadcastService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/broadcast")
@RequiredArgsConstructor
@CrossOrigin(origins = "*") // 개발 시에만, 배포 시 특정 도메인만 허용
@Tag(name = "Broadcast API", description = "라이브 방송 관리 및 시청자 상호작용 API")
public class BroadcastController {

    private final BroadcastService broadcastService;

    /**
     * 방송 페이지 접속 시 정보 조회
     * GET /api/broadcast/{nickname}/info?currentUserId=123
     */
    @GetMapping("/{nickname}/info")
    @Operation(summary = "방송 정보 조회", description = "특정 방송자의 방송 정보 및 시청자 참여 상태를 조회합니다.")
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
     * POST /api/broadcast/start
     * Body: { "userId": 123, "title": "오늘의 주식 분석" }
     */
    @PostMapping("/start")
    @Operation(summary = "방송 시작", description = "새로운 라이브 방송을 시작합니다.")
    public ResponseEntity<StartBroadcastResponse> startBroadcast(
            @RequestBody StartBroadcastRequest request) {

        try {
            StartBroadcastResponse response = broadcastService.startBroadcast(request);
            return ResponseEntity.ok(response);

        } catch (IllegalStateException e) {
            log.error("❌ 방송 시작 실패: {}", e.getMessage());
            if (e.getMessage() != null && e.getMessage().contains("방송 권한")) {
                return ResponseEntity.status(403).build(); // 403 Forbidden (권한 없음)
            }
            return ResponseEntity.status(409).build(); // 409 Conflict (기타 상태 오류)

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
     * POST /api/broadcast/stop
     * Body: { "userId": 123, "streamLogId": 456, "totalViewers": 100,
     * "peakViewers": 50 }
     */
    @PostMapping("/stop")
    @Operation(summary = "방송 종료", description = "진행 중인 방송을 종료하고 스트리밍 로그를 저장합니다.")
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
     * GET /api/broadcast/{nickname}/status
     */
    @GetMapping("/{nickname}/status")
    @Operation(summary = "방송 상태 확인", description = "특정 사용자가 현재 방송 중인지 확인합니다.")
    public ResponseEntity<BroadcastStatusResponse> getBroadcastStatus(
            @PathVariable String nickname) {

        log.info("🎯 방송 상태 조회 요청: nickname={}", nickname);
        try {
            BroadcastStatusResponse response = broadcastService.getBroadcastStatus(nickname);
            log.info("✅ 방송 상태 응답: isLive={}", response.isLive());
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("❌ 방송 상태 조회 실패", e);
            return ResponseEntity.status(500).build();
        }
    }

    /**
     * 시청자 입장
     * POST /api/broadcast/{nickname}/viewer/join?viewerNickname=aaa
     */
    @PostMapping("/{nickname}/viewer/join")
    @Operation(summary = "시청자 입장", description = "방송 시청자가 입장했음을 알리고 시청자 수를 증가시킵니다.")
    public ResponseEntity<Void> viewerJoin(
            @PathVariable String nickname,
            @RequestParam String viewerNickname) {

        try {
            broadcastService.viewerJoin(nickname, viewerNickname);
            return ResponseEntity.ok().build();

        } catch (Exception e) {
            log.error("❌ 시청자 입장 처리 실패", e);
            return ResponseEntity.status(500).build();
        }
    }

    /**
     * 시청자 퇴장
     * POST /api/broadcast/{nickname}/viewer/leave?viewerNickname=aaa
     */
    @PostMapping("/{nickname}/viewer/leave")
    @Operation(summary = "시청자 퇴장", description = "방송 시청자가 퇴장했음을 알리고 시청자 수를 감소시킵니다.")
    public ResponseEntity<Void> viewerLeave(
            @PathVariable String nickname,
            @RequestParam String viewerNickname) {

        try {
            broadcastService.viewerLeave(nickname, viewerNickname);
            return ResponseEntity.ok().build();

        } catch (Exception e) {
            log.error("❌ 시청자 퇴장 처리 실패", e);
            return ResponseEntity.status(500).build();
        }
    }

    /**
     * 헬스 체크
     * GET /api/broadcast/health
     */
    @GetMapping("/health")
    @Operation(summary = "헬스 체크", description = "방송 서버의 정상 작동 여부를 확인합니다.")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Broadcast service is running ✅");
    }

    /**
     * 방송자 Heartbeat (30초마다 호출)
     * POST /api/broadcast/{nickname}/heartbeat
     */
    @PostMapping("/{nickname}/heartbeat")
    @Operation(summary = "방송 하트비트", description = "방송 중인 상태를 유지하기 위해 주기적으로 호출합니다 (30초 간격).")
    public ResponseEntity<Void> heartbeat(@PathVariable String nickname) {
        try {
            broadcastService.updateHeartbeat(nickname);
            return ResponseEntity.ok().build();

        } catch (IllegalStateException e) {
            if ("BROADCAST_PERMISSION_REVOKED".equals(e.getMessage())) {
                log.warn("⛔ Heartbeat 거부 - 권한 없음: {}", nickname);
                return ResponseEntity.status(403).build(); // 403 Forbidden
            }
            log.warn("❌ Heartbeat 실패: {}", e.getMessage());
            return ResponseEntity.badRequest().build();

        } catch (Exception e) {
            log.error("❌ Heartbeat 갱신 실패: {}", nickname, e);
            return ResponseEntity.status(500).build();
        }
    }
}