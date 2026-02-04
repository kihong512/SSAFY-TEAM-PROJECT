package com.ragohaltte.backend.common.aspect;

import com.ragohaltte.backend.common.annotation.RateLimit;
import com.ragohaltte.backend.user.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.concurrent.TimeUnit;

@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class RateLimitAspect {

    private final RedisTemplate<String, Object> redisTemplate;

    @Around("@annotation(rateLimit)")
    public Object handleRateLimit(ProceedingJoinPoint joinPoint, RateLimit rateLimit) throws Throwable {
        HttpServletRequest request = ((ServletRequestAttributes) RequestContextHolder.currentRequestAttributes()).getRequest();
        
        // Identify User (by UserID from Auth or IP if anonymous)
        // Here we assume JWT Auth filter sets the User ID or Principle
        String userId = "anonymous";
        if (request.getUserPrincipal() != null) {
            userId = request.getUserPrincipal().getName();
        } else {
            userId = request.getRemoteAddr();
        }

        String key = "rate_limit:" + rateLimit.key() + ":" + userId;
        long limit = rateLimit.limit();
        long period = rateLimit.period();
        TimeUnit unit = rateLimit.unit();

        try {
            Long count = redisTemplate.opsForValue().increment(key, 1);
            if (count != null && count == 1) {
                redisTemplate.expire(key, period, unit);
            }

            if (count != null && count > limit) {
                log.warn("Rate Limit Exceeded for user {}: key={}", userId, key);
                throw new IllegalStateException("과도한 요청입니다. 잠시 후 다시 시도해주세요.");
            }
        } catch (Exception e) {
            // Redis error should not block logic unless strictly required
            // For now, rethrow implementation-specific limit exception, log others
            if (e instanceof IllegalStateException) throw e;
            log.error("Rate Limit Redis Error", e);
        }

        return joinPoint.proceed();
    }
}
