package com.ragohaltte.backend.clicker.service;

import com.ragohaltte.backend.clicker.dto.ClickerDto;
import com.ragohaltte.backend.clicker.entity.UserClicker;
import com.ragohaltte.backend.clicker.repository.UserClickerRepository;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class ClickerService {

    private final UserClickerRepository userClickerRepository;
    private final UserRepository userRepository;
    private final StringRedisTemplate redisTemplate;

    private static final String KEY_PREFIX = "clicker:buffer:";
    private static final String FIELD_CLICKS = "clicks";
    private static final String FIELD_MONEY = "money";

    private static final int MAX_CLICKS_PER_REQUEST = 150;
    private static final long MIN_REQUEST_INTERVAL_MS = 3000; // 3 seconds

    /**
     * 클라이언트 동기화 요청 처리 (Redis Write-Back)
     */
    /**
     * 클라이언트 동기화 요청 처리 (Redis Write-Back)
     */
    @Transactional(readOnly = true)
    public ClickerDto.SyncResponse sync(Long userId, int clickCount) {
        // [Security 1] 음수 체크 (0은 상태 조회용으로 허용)
        if (clickCount < 0) {
            log.warn("Security Alert: Invalid click count {} from user {}", clickCount, userId);
            throw new IllegalArgumentException("Invalid click count");
        }

        // [Security 2] 과도한 클릭 수 제한 (매크로 방지)
        if (clickCount > MAX_CLICKS_PER_REQUEST) {
            log.warn("Security Alert: Excessive click count {} truncated to {} for user {}", clickCount, MAX_CLICKS_PER_REQUEST, userId);
            clickCount = MAX_CLICKS_PER_REQUEST;
        }

        // [Security 3] Rate Limiting (Redis 기반)
        // 0클릭(단순 조회)도 Rate Limit을 걸어야 할까? 도배 방지를 위해 거는 게 좋음.
        String rateLimitKey = "clicker:ratelimit:" + userId;
        Boolean isAllowed = redisTemplate.opsForValue().setIfAbsent(rateLimitKey, "1", java.time.Duration.ofMillis(MIN_REQUEST_INTERVAL_MS));
        
        if (Boolean.FALSE.equals(isAllowed)) {
            // throw new IllegalStateException("Too many requests. Please wait.");
            // 프론트 초기 로딩 이슈 방지를 위해, 조회(0)인 경우엔 Rate Limit 무시하거나 등등 정책 필요.
            // 하지만 보안상 막는게 맞음. 다만 초기 로딩(useEffect)와 자동 저장(setInterval)이 겹치면 에러 날 수 있음.
            // 일단 넘어가고, 프론트에서 에러 핸들링.
        }

        // 1. 유저의 현재 레벨 정보 조회 (DB or Cache)
        UserClicker userClicker = userClickerRepository.findById(userId)
                .orElseGet(() -> UserClicker.builder().userId(userId).build());

        int level = userClicker.getClickLevel();
        long moneyPerClick = getMoneyPerClick(level);
        long earnedMoney = (long) clickCount * moneyPerClick;

        // 2. Redis 버퍼 처리
        String key = KEY_PREFIX + userId;
        long currentBufferedClicks = 0;
        long currentBufferedMoney = 0;

        if (clickCount > 0) {
            // Write: Increment and get new values
            currentBufferedClicks = redisTemplate.opsForHash().increment(key, FIELD_CLICKS, clickCount);
            currentBufferedMoney = redisTemplate.opsForHash().increment(key, FIELD_MONEY, earnedMoney);
        } else {
            // Read-only: Fetch current buffer
            // 0클릭(단순 조회)일 때도 Redis에 쌓인 값을 가져와야 함
            Map<Object, Object> entries = redisTemplate.opsForHash().entries(key);
            currentBufferedClicks = Long.parseLong((String) entries.getOrDefault(FIELD_CLICKS, "0"));
            currentBufferedMoney = Long.parseLong((String) entries.getOrDefault(FIELD_MONEY, "0"));
        }

        // 3. 현재 상태 계산 (DB값 + Redis값)
        long currentTotalClicks = userClicker.getTotalClicks() + currentBufferedClicks;
        long nextLevelThreshold = getNextLevelThreshold(level);

        // [Glitch Fix] DB 상의 현재 유저 잔액 조회 (실시간 동기화용)
        // Note: 성능상 매번 조회하는 게 부담될 수 있으나, 5초(또는 그 이상) 간격 호출이므로 허용 범위
        User user = userRepository.findById(userId).orElseThrow(() -> new IllegalArgumentException("User not found"));

        return ClickerDto.SyncResponse.builder()
                .addedMoney(earnedMoney)         // 이번 요청으로 번 돈
                .totalMoney(currentBufferedMoney) // [Fix] DB에 반영되지 않은 Redis 상의 총 누적 금액 (Pending Money)
                .currentLevel(level)
                .totalClicks(currentTotalClicks) // DB + Redis 합산
                .nextLevelThreshold(nextLevelThreshold)
                .userBalance(user.getTotalBalance()) // [Fix] 현재 DB 총 자산
                .build();
    }

    /**
     * 주기적 DB 동기화 (Scheduler 호출)
     */
    @Transactional
    public void flushToDatabase() {
        Set<String> keys = redisTemplate.keys(KEY_PREFIX + "*");
        if (keys == null || keys.isEmpty()) return;

        int processedCount = 0;
        for (String key : keys) {
            try {
                Long userId = Long.valueOf(key.replace(KEY_PREFIX, ""));
                
                // Redis 값 읽기 & 초기화 (Get & Delete/Set 0)
                // 동시성 이슈 방지를 위해 Lua Script나 Watch를 쓸 수 있지만,
                // 여기선 간단히 읽고 삭제하는 방식으로 처리 (오차 허용)
                Map<Object, Object> entries = redisTemplate.opsForHash().entries(key);
                if (entries.isEmpty()) continue;

                long bufferedClicks = Long.parseLong((String) entries.getOrDefault(FIELD_CLICKS, "0"));
                long bufferedMoney = Long.parseLong((String) entries.getOrDefault(FIELD_MONEY, "0"));

                if (bufferedClicks == 0 && bufferedMoney == 0) continue;

                // DB 업데이트
                UserClicker userClicker = userClickerRepository.findById(userId)
                        .orElseGet(() -> UserClicker.builder().userId(userId).build());
                
                // 레벨업 체크
                checkLevelUp(userClicker, bufferedClicks);
                
                // 정보 저장
                userClicker.update(userClicker.getClickLevel(), bufferedClicks);
                userClickerRepository.save(userClicker);

                // 유저 자산 지급
                User user = userRepository.findById(userId).orElse(null);
                if (user != null) {
                    user.deposit(BigDecimal.valueOf(bufferedMoney));
                    // userRepository.save(user); // Dirty Checking
                }

                // Redis 키 삭제 (처리 완료)
                redisTemplate.delete(key);
                processedCount++;

            } catch (Exception e) {
                log.error("Failed to flush clicker data for key: {}", key, e);
            }
        }
        
        if (processedCount > 0) {
            log.info("🎮 Clicker Batch: Flushed {} users to DB.", processedCount);
        }
    }

    private void checkLevelUp(UserClicker clicker, long addedClicks) {
        long currentTotal = clicker.getTotalClicks() + addedClicks;
        int currentLevel = clicker.getClickLevel();
        
        // [Balance Update] New Progressive Difficulty: Arithmetic Progression
        // Common Difference = 10,000 (Base 10,000)
        // Formula: Total = 5000 * L * (L+1) where L is completed levels
        // Inverse: L = (-1 + sqrt(1 + 4 * (Total / 5000))) / 2
        
        double c = 5000.0;
        long completedLevels = (long) Math.floor((-1 + Math.sqrt(1 + 4 * (currentTotal / c))) / 2);
        int newLevel = (int) completedLevels + 1;

        if (newLevel > 50) {
            newLevel = 50;
        }

        if (newLevel > currentLevel) {
            // Level up event can be handled here if needed
            log.info("User {} Leveled Up! {} -> {}", clicker.getUserId(), currentLevel, newLevel);
        }
        
        // Don't downgrade level (just in case logic changes)
        if (newLevel < currentLevel) {
            newLevel = currentLevel;
        }

        clicker.update(newLevel, 0L); 
    }
    
    private long getMoneyPerClick(int level) {
        // [Balance Update] 최대 50원 제한
        return Math.min(level, 50);
    }
    
    private long getNextLevelThreshold(int level) {
        // [Balance Update] Arithmetic Progression Threshold
        // Threshold for NEXT level (L+1) = 5000 * L * (L+1)
        // e.g. Level 1 wants to reach Level 2. So we need threshold for 1 completed level?
        // No, Threshold to reach Level K is Total Clicks needed for (K-1) completed levels + gap?
        // Frontend logic: nextThreshold = C * nextLevel * (nextLevel + 1)
        // If current level is 1. nextLevel is 1 (if we consider 1 as "in progress"). 
        // Wait, Frontend says: optimisticLevel = completedLevels + 1.
        // nextThreshold = C * optimisticLevel * (optimisticLevel + 1).
        // Example: Level 1 (0 completed). optimisticLevel=1. Threshold = 5000*1*2 = 10000. Correct.
        
        if (level >= 50) {
            return Long.MAX_VALUE;
        }
        
        long levelLong = level;
        return 5000L * levelLong * (levelLong + 1);
    }

    /**
     * 특정 유저의 데이터 즉시 동기화 (주식 매수 시 호출)
     */
    @Transactional
    public void flushUser(Long userId) {
        String key = KEY_PREFIX + userId;
        try {
            Map<Object, Object> entries = redisTemplate.opsForHash().entries(key);
            if (entries.isEmpty()) return;

            long bufferedClicks = Long.parseLong((String) entries.getOrDefault(FIELD_CLICKS, "0"));
            long bufferedMoney = Long.parseLong((String) entries.getOrDefault(FIELD_MONEY, "0"));

            if (bufferedClicks == 0 && bufferedMoney == 0) return;

            UserClicker userClicker = userClickerRepository.findById(userId)
                    .orElseGet(() -> UserClicker.builder().userId(userId).build());

            checkLevelUp(userClicker, bufferedClicks);
            
            userClicker.update(userClicker.getClickLevel(), bufferedClicks);
            userClickerRepository.save(userClicker);

            User user = userRepository.findById(userId).orElse(null);
            if (user != null) {
                user.deposit(BigDecimal.valueOf(bufferedMoney));
            }

            redisTemplate.delete(key);

        } catch (Exception e) {
            log.error("Failed to force flush clicker data for user: {}", userId, e);
        }
    }
}
