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
import java.util.List;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import io.agora.media.RtcTokenBuilder;
import io.agora.media.RtcTokenBuilder.Role;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class BroadcastServiceImpl implements BroadcastService {

    private final StreamLogRepository streamLogRepository;
    private final UserRepository userRepository;
    private final RedisTemplate<String, BroadcastState> redisTemplate;
    private final org.springframework.data.redis.core.StringRedisTemplate stringRedisTemplate;
    private final com.ragohaltte.backend.trade.service.TradeService tradeService;
    private final com.ragohaltte.backend.asset.repository.AssetRepository assetRepository;
    private final com.ragohaltte.backend.asset.service.AssetService assetService;
    private final com.ragohaltte.backend.common.service.GameStateService gameStateService;

    @Value("${agora.app-id}")
    private String appId;

    @Value("${agora.app-certificate}")
    private String appCertificate;

    private static final String REDIS_KEY_PREFIX = "broadcast:";
    private static final String VIEWERS_KEY_PREFIX = "broadcast:viewers:";
    private static final int TOKEN_EXPIRATION_TIME = 3600; // 1시간

    // ========== 방송 관리 ==========

    @Override
    @Transactional
    public StartBroadcastResponse startBroadcast(StartBroadcastRequest request) {

        // 1. User 조회
        User user = userRepository.findById(Long.valueOf(request.getUserId()))
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다: " + request.getUserId()));

        // 2. 방송 권한 체크
        if (!Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new IllegalStateException("이메일 인증이 완료되지 않았습니다. 방송을 시작하려면 이메일을 인증해주세요.");
        }

        if (!user.getCanStream()) {
            throw new IllegalStateException("방송 권한이 없습니다. 관리자에게 문의하세요.");
        }

        // 3. 기존 Redis 상태 강제 정리 (안전장치)
        // DB와 Redis 상태가 불일치할 수 있으므로, 방송 시작 전에 무조건 정리
        String nickname = user.getNickname();
        String redisKey = REDIS_KEY_PREFIX + nickname;

        try {
            BroadcastState existingState = redisTemplate.opsForValue().get(redisKey);
            if (existingState != null) {
                log.warn("⚠️ 기존 방송 상태 발견 - 강제 정리: {}", nickname);
                redisTemplate.delete(redisKey);
                stringRedisTemplate.delete(VIEWERS_KEY_PREFIX + nickname);
            }
        } catch (Exception e) {
            // Redis 타입 에러 등 - 무조건 삭제
            log.warn("⚠️ Redis 상태 조회 실패 - 강제 삭제: {} (에러: {})", nickname, e.getMessage());
            try {
                redisTemplate.delete(redisKey);
                stringRedisTemplate.delete(VIEWERS_KEY_PREFIX + nickname);
            } catch (Exception deleteEx) {
                log.error("❌ Redis 키 삭제 실패: {}", redisKey, deleteEx);
            }
        }

        // 4. User의 isStreaming 플래그도 강제 초기화 (안전장치)
        if (user.getIsStreaming()) {
            log.warn("⚠️ User isStreaming 플래그가 true - 강제 초기화: {}", nickname);
            user.endStream(0L); // 방송 시간 0초로 종료 처리
            userRepository.save(user);
        }

        // 5. 채널 정보 생성 (Agora 정책: 한글 불가 -> UserId 사용)
        String channelName = generateChannelName(String.valueOf(user.getId()));
        int uid = generateUid();

        AgoraTokenRequest tokenRequest = new AgoraTokenRequest(channelName, uid, true);
        AgoraTokenResponse tokenResponse = generateToken(tokenRequest);

        // 5. StreamLog 생성 (User 참조 설정)
        StreamLog streamLog = StreamLog.builder()
                .user(user) // User 객체 설정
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

        // 6. User 방송 상태 업데이트
        user.startStream();
        userRepository.save(user);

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

        // redisKey는 이미 위에서 선언됨
        redisTemplate.opsForValue().set(redisKey, state);
        log.info("📝 Redis 저장: key={}, nickname={}, status={}", redisKey, nickname, state.getStatus());

        log.info("✅ 방송 시작: {} (userId: {})", nickname, user.getId());

        return StartBroadcastResponse.builder()
                .appId(appId)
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
        // 1. StreamLog 조회
        StreamLog streamLog = streamLogRepository.findById(request.getStreamLogId())
                .orElseThrow(() -> new IllegalArgumentException("방송 로그를 찾을 수 없습니다."));

        // 2. 중복 처리 방지 (이미 종료된 방송)
        if (streamLog.getEndTime() != null) {
            log.warn("⚠️ 이미 종료된 방송입니다. streamLogId={}", request.getStreamLogId());
            return;
        }

        // 3. User 조회
        User user = streamLog.getUser();
        if (user == null) {
            throw new IllegalStateException("방송과 연결된 사용자를 찾을 수 없습니다.");
        }

        LocalDateTime endTime = LocalDateTime.now();
        long durationSeconds = Duration.between(streamLog.getStartTime(), endTime).getSeconds();

        // 4. 보상 지급
        BigDecimal reward = calculateAndGiveReward(user, durationSeconds);

        // 5. StreamLog 업데이트
        streamLog.updateEndInfo(
                endTime,
                durationSeconds,
                request.getTotalViewers(),
                request.getPeakViewers(),
                reward);

        streamLogRepository.save(streamLog);

        // 6. User 방송 종료 처리
        user.endStream(durationSeconds);
        userRepository.save(user);

        // 7. BroadcastState 제거
        String nickname = user.getNickname();
        String redisKey = REDIS_KEY_PREFIX + nickname;
        redisTemplate.delete(redisKey);
        stringRedisTemplate.delete(VIEWERS_KEY_PREFIX + nickname);

        log.info("✅ 방송 종료: {} (userId: {}, 방송시간: {}초, 보상: {}장)", nickname, user.getId(), durationSeconds, reward);
    }

    @Override
    @Transactional(readOnly = true)
    public BroadcastInfoResponse getBroadcastInfo(String nickname, Integer currentUserId) {

        // 닉네임으로 User 조회
        User user = userRepository.findByNickname(nickname)
                .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다: " + nickname));

        boolean isOwner = currentUserId != null && currentUserId.equals(user.getId().intValue());

        String redisKey = REDIS_KEY_PREFIX + nickname;
        BroadcastState state = redisTemplate.opsForValue().get(redisKey);

        // [Real-time Check] Verify if the broadcast is actually alive (Heartbeat check)
        if (state != null && "LIVE".equals(state.getStatus())) {
            long currentTime = System.currentTimeMillis();
            long timeSinceLastHeartbeat = currentTime - state.getLastHeartbeatTime();
            long timeoutThreshold = 90_000; // 90 seconds

            if (timeSinceLastHeartbeat > timeoutThreshold) {
                log.warn("⏰ On-demand zombie check detected dead stream: {} (Last heartbeat: {}s ago)", nickname,
                        timeSinceLastHeartbeat / 1000);
                // Treat as offline
                state = null;
                // Optionally: Trigger cleanup async or delete key?
                // For safety, we just return offline status here so the user sees "Not Live".
                // The scheduler will handle the DB/Reward cleanup.
            }
        }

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
                .canStream(user.getCanStream()) // User의 실제 canStream 값 사용
                .appId(appId)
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
                .totalStreamTime(user.getTotalStreamTimeSeconds())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public BroadcastStatusResponse getBroadcastStatus(String nickname) {

        String redisKey = REDIS_KEY_PREFIX + nickname;
        BroadcastState state = redisTemplate.opsForValue().get(redisKey);
        log.info("🔍 Redis 조회: key={}, state={}", redisKey, state != null ? state.getStatus() : "NULL");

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
        BroadcastState state = redisTemplate.opsForValue().get(redisKey);

        return state != null && "LIVE".equals(state.getStatus());
    }

    // ========== 시청자 관리 ==========

    @Override
    public void viewerJoin(String broadcasterNickname, String viewerNickname) {

        String redisKey = REDIS_KEY_PREFIX + broadcasterNickname;
        BroadcastState state = redisTemplate.opsForValue().get(redisKey);

        if (state == null) {
            log.warn("⚠️ 방송 상태를 찾을 수 없습니다 - nickname: {}", broadcasterNickname);
            return;
        }

        // Add viewer to Set for accurate counting
        String viewersKey = VIEWERS_KEY_PREFIX + broadcasterNickname;
        stringRedisTemplate.opsForSet().add(viewersKey, viewerNickname);

        Long count = stringRedisTemplate.opsForSet().size(viewersKey);
        int viewerCount = count != null ? count.intValue() : 0;

        state = state.toBuilder()
                .viewerCount(viewerCount)
                .peakViewers(Math.max(state.getPeakViewers(), viewerCount))
                .build();

        redisTemplate.opsForValue().set(redisKey, state);
    }

    @Override
    public void viewerLeave(String broadcasterNickname, String viewerNickname) {

        String redisKey = REDIS_KEY_PREFIX + broadcasterNickname;
        BroadcastState state = redisTemplate.opsForValue().get(redisKey);

        if (state == null) {
            return;
        }

        // Remove viewer from Set
        String viewersKey = VIEWERS_KEY_PREFIX + broadcasterNickname;
        stringRedisTemplate.opsForSet().remove(viewersKey, viewerNickname);

        Long count = stringRedisTemplate.opsForSet().size(viewersKey);
        int viewerCount = count != null ? count.intValue() : 0;

        state = state.toBuilder()
                .viewerCount(viewerCount)
                .build();

        redisTemplate.opsForValue().set(redisKey, state);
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
        BroadcastState state = redisTemplate.opsForValue().get(redisKey);

        if (state == null || !"LIVE".equals(state.getStatus())) {
            log.warn("⚠️ Heartbeat 갱신 실패 - 방송 중이 아님: {}", nickname);
            return;
        }

        // 랭킹 권한 체크
        User user = userRepository.findByNickname(nickname).orElse(null);
        if (user != null && !Boolean.TRUE.equals(user.getCanStream())) {
            log.warn("⛔ 방송 권한 상실 (랭킹 하락 등): {}", nickname);
            throw new IllegalStateException("BROADCAST_PERMISSION_REVOKED");
        }

        // lastHeartbeatTime 갱신
        state = state.toBuilder()
                .lastHeartbeatTime(System.currentTimeMillis())
                .build();

        redisTemplate.opsForValue().set(redisKey, state);
    }

    @Override
    @Transactional
    public void cleanupTimedOutBroadcasts() {
        long currentTime = System.currentTimeMillis();
        long timeoutThreshold = 90_000; // 90초 (30초 heartbeat * 3)

        // Redis에서 모든 broadcast 키 조회
        var keys = redisTemplate.keys(REDIS_KEY_PREFIX + "*");
        if (keys == null) {
            return;
        }

        keys.forEach(key -> {
            BroadcastState state = null;
            try {
                state = redisTemplate.opsForValue().get(key);
            } catch (Exception e) {
                // Redis 타입 불일치 에러 처리 (WRONGTYPE)
                log.warn("⚠️ Redis 키 타입 불일치 - 삭제: {} (에러: {})", key, e.getMessage());
                try {
                    redisTemplate.delete(key);
                } catch (Exception deleteEx) {
                    log.error("❌ 잘못된 Redis 키 삭제 실패: {}", key, deleteEx);
                }
                return;
            }

            if (state == null || !"LIVE".equals(state.getStatus())) {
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

                    if (streamLog != null && streamLog.getEndTime() == null) {
                        LocalDateTime endTime = LocalDateTime.now();
                        long durationSeconds = Duration.between(streamLog.getStartTime(), endTime).getSeconds();

                        // User 방송 종료 및 보상 처리
                        User user = streamLog.getUser();
                        BigDecimal reward = calculateAndGiveReward(user, durationSeconds);

                        // StreamLog 업데이트 (보상 기록)
                        streamLog.updateEndInfo(
                                endTime,
                                durationSeconds,
                                state.getViewerCount(),
                                state.getPeakViewers(),
                                reward);

                        streamLogRepository.save(streamLog);

                        if (user != null) {
                            user.endStream(durationSeconds);
                            userRepository.save(user);
                            log.info("✅ User 방송 시간 및 보상 업데이트: {} ({}초, {}장)", user.getNickname(), durationSeconds,
                                    reward);
                        }
                    }

                    // Redis에서 제거
                    redisTemplate.delete(key);
                    stringRedisTemplate.delete(VIEWERS_KEY_PREFIX + state.getNickname());
                    log.info("✅ 타임아웃 방송 자동 종료 완료: {}", state.getNickname());

                } catch (Exception e) {
                    log.error("❌ 타임아웃 방송 종료 실패: {}", state.getNickname(), e);
                }
            }
        });
    }

    // ========== Private Helper Methods ==========

    /**
     * 방송 보상 계산 및 지급
     * - 30분당 랜덤 주식 1주 지급
     */
    private BigDecimal calculateAndGiveReward(User user, long durationSeconds) {
        if (user == null || durationSeconds < 1800) // 30분 = 1800초
            return BigDecimal.ZERO;

        try {
            List<com.ragohaltte.backend.asset.entity.Asset> allAssets = assetRepository.findAll();
            if (allAssets.isEmpty())
                return BigDecimal.ZERO;

            // [Fix] Filter for Listed Assets Only based on Game Date
            Object dateObj = redisTemplate.opsForValue().get("GAME:CURRENT_DATE");
            java.time.LocalDate currentDate = (dateObj != null)
                    ? java.time.LocalDate.parse(dateObj.toString())
                    : gameStateService.getStartDate();

            List<com.ragohaltte.backend.asset.entity.Asset> listedAssets = allAssets.stream()
                    .filter(asset -> asset.getListingDate() == null || !asset.getListingDate().isAfter(currentDate))
                    .toList();

            if (listedAssets.isEmpty()) {
                log.warn("No listed assets available for reward at date {}", currentDate);
                return BigDecimal.ZERO;
            }

            long rewardCount = durationSeconds / 1800; // 30분당 1주
            BigDecimal totalValue = BigDecimal.ZERO;

            log.info("🎁 Processing Streaming Rewards: User={}, Duration={}s, Count={}", user.getNickname(),
                    durationSeconds, rewardCount);

            for (int i = 0; i < rewardCount; i++) {
                // Pick Random Asset from Listed Assets
                int randomIndex = (int) (Math.random() * listedAssets.size());
                com.ragohaltte.backend.asset.entity.Asset randomAsset = listedAssets.get(randomIndex);

                // Gift 1 Stock
                tradeService.giftStock(user, randomAsset, 1);

                // Calculate Value
                BigDecimal currentPrice = assetService.getCurrentPriceValue(randomAsset.getId());
                totalValue = totalValue.add(currentPrice);
            }

            log.info("🎁 Reward Summary: User={}, Total Items={}, Total Value={}", user.getNickname(), rewardCount,
                    totalValue);

            return totalValue;

        } catch (Exception e) {
            log.error("Failed to give streaming reward stock", e);
            return BigDecimal.ZERO;
        }
    }

    private String generateChannelName(String nickname) {
        return nickname + "-" + System.currentTimeMillis();
    }

    private int generateUid() {
        return (int) (Math.random() * 100000);
    }
}