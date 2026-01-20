package com.ragohaltte.backend.broadcast.service.impl;

import com.ragohaltte.backend.broadcast.dto.request.AgoraTokenRequest;
import com.ragohaltte.backend.broadcast.dto.request.StartBroadcastRequest;
import com.ragohaltte.backend.broadcast.dto.request.StopBroadcastRequest;
import com.ragohaltte.backend.broadcast.dto.response.AgoraTokenResponse;
import com.ragohaltte.backend.broadcast.dto.response.BroadcastInfoResponse;
import com.ragohaltte.backend.broadcast.dto.response.BroadcastStatusResponse;
import com.ragohaltte.backend.broadcast.dto.response.StartBroadcastResponse;
import com.ragohaltte.backend.broadcast.entity.BroadcastState;
import com.ragohaltte.backend.broadcast.entity.StreamLog;
import com.ragohaltte.backend.broadcast.repository.StreamLogRepository;
import com.ragohaltte.backend.broadcast.service.BroadcastService;
import io.agora.media.RtcTokenBuilder;
import io.agora.media.RtcTokenBuilder.Role;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class BroadcastServiceImpl implements BroadcastService {

    private final StreamLogRepository streamLogRepository;
    // Redis 제거!
    // private final RedisTemplate<String, BroadcastState> redisTemplate;

    // 임시: 메모리 Map 사용 (서버 재시작 시 데이터 사라짐)
    private final Map<String, BroadcastState> broadcastStateMap = new ConcurrentHashMap<>();

    @Value("${agora.app-id}")
    private String appId;

    @Value("${agora.app-certificate}")
    private String appCertificate;

    private static final String REDIS_KEY_PREFIX = "broadcast:";
    private static final int TOKEN_EXPIRATION_TIME = 3600; // 1시간

    // ========== 방송 관리 ==========

    @Override
    @Transactional
    public StartBroadcastResponse startBroadcast(StartBroadcastRequest request) {

        String nickname = "user-" + request.getUserId();

        if (isUserBroadcasting(request.getUserId())) {
            throw new IllegalStateException("이미 방송 중입니다.");
        }

        String channelName = generateChannelName(nickname);
        int uid = generateUid();

        AgoraTokenRequest tokenRequest = new AgoraTokenRequest(channelName, uid, true);
        AgoraTokenResponse tokenResponse = generateToken(tokenRequest);

        StreamLog streamLog = StreamLog.builder()
                .title(request.getTitle())
                .streamKey(UUID.randomUUID().toString())
                .boostRate(BigDecimal.valueOf(1.0))
                .totalViewers(0)
                .peakViewers(0)
                .totalBoostEarned(BigDecimal.ZERO)
                .startTime(LocalDateTime.now())
                .isProcessed(false)
                .build();

        streamLog = streamLogRepository.save(streamLog);

        BroadcastState state = BroadcastState.builder()
                .userId(request.getUserId())
                .nickname(nickname)
                .channelName(channelName)
                .streamKey(streamLog.getStreamKey())
                .status("LIVE")
                .streamLogId(streamLog.getId())
                .startTime(System.currentTimeMillis())
                .title(request.getTitle())
                .viewerCount(0)
                .peakViewers(0)
                .boostRate(BigDecimal.valueOf(1.0))
                .lastHeartbeatTime(System.currentTimeMillis()) // 초기 heartbeat 시간 설정
                .build();

        String redisKey = REDIS_KEY_PREFIX + nickname;
        // Redis → Map
        broadcastStateMap.put(redisKey, state);

        return StartBroadcastResponse.builder()
                .channelName(channelName)
                .token(tokenResponse.getToken())
                .uid(tokenResponse.getUid())
                .streamKey(streamLog.getStreamKey())
                .streamLogId(streamLog.getId())
                .startTime(System.currentTimeMillis())
                .build();
    }

    @Override
    @Transactional
    public void stopBroadcast(StopBroadcastRequest request) {
        String nickname = "user-" + request.getUserId();

        StreamLog streamLog = streamLogRepository.findById(request.getStreamLogId())
                .orElseThrow(() -> new IllegalArgumentException("방송 로그를 찾을 수 없습니다."));

        LocalDateTime endTime = LocalDateTime.now();
        long durationSeconds = Duration.between(streamLog.getStartTime(), endTime).getSeconds();

        streamLog.updateEndInfo(
                endTime,
                durationSeconds,
                request.getTotalViewers(),
                request.getPeakViewers(),
                request.getTotalBoostEarned());

        streamLogRepository.save(streamLog);

        String redisKey = REDIS_KEY_PREFIX + nickname;
        // Redis → Map
        broadcastStateMap.remove(redisKey);
    }

    @Override
    @Transactional(readOnly = true)
    public BroadcastInfoResponse getBroadcastInfo(String nickname, Integer currentUserId) {

        Integer broadcasterId = null;
        try {
            broadcasterId = Integer.parseInt(nickname.replace("user-", ""));
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("잘못된 닉네임 형식입니다.");
        }

        boolean isOwner = currentUserId != null && currentUserId.equals(broadcasterId);

        String redisKey = REDIS_KEY_PREFIX + nickname;
        // Redis → Map
        BroadcastState state = broadcastStateMap.get(redisKey);

        boolean isLive = state != null && "LIVE".equals(state.getStatus());

        String token = null;
        Integer uid = null;
        String channelName = null;

        if (isLive || isOwner) {
            channelName = isLive ? state.getChannelName() : generateChannelName(nickname);
            uid = generateUid();
            boolean isHost = isOwner && isLive;

            AgoraTokenRequest tokenRequest = new AgoraTokenRequest(channelName, uid, isHost);
            AgoraTokenResponse tokenResponse = generateToken(tokenRequest);
            token = tokenResponse.getToken();
        }

        return BroadcastInfoResponse.builder()
                .isOwner(isOwner)
                .isLive(isLive)
                .canStream(true)
                .channelName(channelName)
                .token(token)
                .uid(uid)
                .broadcasterNickname(nickname)
                .broadcastTitle(isLive ? state.getTitle() : null)
                .startTime(isLive ? state.getStartTime() : null)
                .streamLogId(isLive ? state.getStreamLogId() : null)
                .viewerCount(isLive ? state.getViewerCount() : 0)
                .peakViewers(isLive ? state.getPeakViewers() : 0)
                .boostRate(isLive ? state.getBoostRate() : null)
                .totalStreamTime(0L)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public BroadcastStatusResponse getBroadcastStatus(String nickname) {

        String redisKey = REDIS_KEY_PREFIX + nickname;
        // Redis → Map
        BroadcastState state = broadcastStateMap.get(redisKey);

        boolean isLive = state != null && "LIVE".equals(state.getStatus());

        if (!isLive) {
            return BroadcastStatusResponse.builder()
                    .isLive(false)
                    .build();
        }

        return BroadcastStatusResponse.builder()
                .isLive(true)
                .channelName(state.getChannelName())
                .title(state.getTitle())
                .startTime(state.getStartTime())
                .viewerCount(state.getViewerCount())
                .peakViewers(state.getPeakViewers())
                .boostRate(state.getBoostRate())
                .build();
    }

    @Override
    public boolean isUserBroadcasting(Integer userId) {
        String nickname = "user-" + userId;
        String redisKey = REDIS_KEY_PREFIX + nickname;
        // Redis → Map
        BroadcastState state = broadcastStateMap.get(redisKey);

        return state != null && "LIVE".equals(state.getStatus());
    }

    // ========== 시청자 관리 ==========

    @Override
    public void viewerJoin(String nickname) {

        String redisKey = REDIS_KEY_PREFIX + nickname;
        // Redis → Map
        BroadcastState state = broadcastStateMap.get(redisKey);

        if (state == null) {
            log.warn("⚠️ 방송 상태를 찾을 수 없습니다 - nickname: {}", nickname);
            return;
        }

        state = state.toBuilder()
                .viewerCount(state.getViewerCount() + 1)
                .peakViewers(Math.max(state.getPeakViewers(), state.getViewerCount() + 1))
                .build();

        // Redis → Map
        broadcastStateMap.put(redisKey, state);
    }

    @Override
    public void viewerLeave(String nickname) {

        String redisKey = REDIS_KEY_PREFIX + nickname;
        // Redis → Map
        BroadcastState state = broadcastStateMap.get(redisKey);

        if (state == null) {
            return;
        }

        state = state.toBuilder()
                .viewerCount(Math.max(0, state.getViewerCount() - 1))
                .build();

        // Redis → Map
        broadcastStateMap.put(redisKey, state);
    }

    // ========== Agora 토큰 관리 ==========

    @Override
    public AgoraTokenResponse generateToken(AgoraTokenRequest request) {
        try {
            int timestamp = (int) (System.currentTimeMillis() / 1000);
            int privilegeExpireTime = timestamp + TOKEN_EXPIRATION_TIME;

            Role role = request.isHost()
                    ? Role.Role_Publisher
                    : Role.Role_Subscriber;

            RtcTokenBuilder tokenBuilder = new RtcTokenBuilder();
            String token = tokenBuilder.buildTokenWithUid(
                    appId,
                    appCertificate,
                    request.getChannelName(),
                    request.getUid(),
                    role,
                    privilegeExpireTime);

            return new AgoraTokenResponse(
                    token,
                    appId,
                    request.getUid(),
                    request.getChannelName(),
                    privilegeExpireTime * 1000L);

        } catch (Exception e) {
            log.error("❌ Agora 토큰 생성 실패", e);
            throw new RuntimeException("토큰 생성 실패: " + e.getMessage());
        }
    }

    @Override
    public AgoraTokenResponse refreshToken(AgoraTokenRequest request) {
        return generateToken(request);
    }

    // ========== Heartbeat 관리 ==========

    @Override
    public void updateHeartbeat(String nickname) {
        String redisKey = REDIS_KEY_PREFIX + nickname;
        BroadcastState state = broadcastStateMap.get(redisKey);

        if (state == null || !"LIVE".equals(state.getStatus())) {
            log.warn("⚠️ Heartbeat 갱신 실패 - 방송 중이 아님: {}", nickname);
            return;
        }

        // lastHeartbeatTime 갱신
        state = state.toBuilder()
                .lastHeartbeatTime(System.currentTimeMillis())
                .build();

        broadcastStateMap.put(redisKey, state);
    }

    @Override
    public void cleanupTimedOutBroadcasts() {
        long currentTime = System.currentTimeMillis();
        long timeoutThreshold = 90_000; // 90초 (30초 heartbeat * 3)

        broadcastStateMap.forEach((key, state) -> {
            if (!"LIVE".equals(state.getStatus())) {
                return;
            }

            long timeSinceLastHeartbeat = currentTime - state.getLastHeartbeatTime();

            if (timeSinceLastHeartbeat > timeoutThreshold) {
                log.warn("⏰ 방송 타임아웃 감지 - 자동 종료: {} (마지막 heartbeat: {}초 전)",
                        state.getNickname(), timeSinceLastHeartbeat / 1000);

                // 방송 자동 종료
                try {
                    StreamLog streamLog = streamLogRepository.findById(state.getStreamLogId())
                            .orElse(null);

                    if (streamLog != null) {
                        LocalDateTime endTime = LocalDateTime.now();
                        long durationSeconds = Duration.between(streamLog.getStartTime(), endTime).getSeconds();

                        streamLog.updateEndInfo(
                                endTime,
                                durationSeconds,
                                state.getViewerCount(),
                                state.getPeakViewers(),
                                BigDecimal.ZERO);

                        streamLogRepository.save(streamLog);
                    }

                    // 메모리에서 제거
                    broadcastStateMap.remove(key);
                    log.info("✅ 타임아웃 방송 자동 종료 완료: {}", state.getNickname());

                } catch (Exception e) {
                    log.error("❌ 타임아웃 방송 종료 실패: {}", state.getNickname(), e);
                }
            }
        });
    }

    // ========== Private Helper Methods ==========

    private String generateChannelName(String nickname) {
        return nickname + "-" + System.currentTimeMillis();
    }

    private int generateUid() {
        return (int) (Math.random() * 100000);
    }
}