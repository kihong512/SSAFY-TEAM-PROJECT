package com.ragohaltte.backend.chat.service;

import com.ragohaltte.backend.chat.dto.ChatMessage;
import com.ragohaltte.backend.infrastructure.external.GmsApiService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ChatService {

    private final RedisTemplate<String, Object> redisTemplate;
    private final SimpMessagingTemplate messagingTemplate;
    private final GmsApiService gmsApiService;

    private static final String CHAT_KEY_PREFIX = "chat:room:";
    private static final int MAX_HISTORY_SIZE = 50;
    private static final int AI_CONTEXT_SIZE = 10;

    public void saveMessage(Long assetId, ChatMessage.Request message) {
        String key = CHAT_KEY_PREFIX + assetId;
        
        // Store as Response object (Structured data) for frontend retrieval
        ChatMessage.Response cachedMsg = ChatMessage.Response.builder()
                .assetId(assetId)
                .content(message.getContent())
                .sender(message.getNickname())
                .timestamp(LocalDateTime.now())
                .build();

        redisTemplate.opsForList().rightPush(key, cachedMsg);
        redisTemplate.opsForList().trim(key, -MAX_HISTORY_SIZE, -1); // Keep last N
        redisTemplate.expire(key, 1, TimeUnit.DAYS); // Expire after 24h
    }

    public List<ChatMessage.Response> getChatHistory(Long assetId) {
        String key = CHAT_KEY_PREFIX + assetId;
        try {
            List<Object> rawList = redisTemplate.opsForList().range(key, 0, -1); // Get all
            if (rawList == null) {
                log.info("Redis list is null for key: {}", key);
                return List.of();
            }
            log.info("Retrieved {} messages from Redis for asset {}", rawList.size(), assetId);
            
            return rawList.stream()
                    .filter(obj -> {
                        if (obj instanceof ChatMessage.Response) {
                            return true;
                        } else {
                            log.warn("Skipping invalid/legacy message type in Redis: {}", obj.getClass().getName());
                            return false;
                        }
                    })
                    .map(obj -> (ChatMessage.Response) obj)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            log.error("Failed to retrieve chat history for asset {}. Returning empty list.", assetId, e);
            return List.of();
        }
    }

    @org.springframework.scheduling.annotation.Async
    public void triggerAiBot(Long assetId) {
        log.info("Triggering AI Bot for asset {}", assetId);
        List<ChatMessage.Response> historyObjs = getChatHistory(assetId);
        if (historyObjs.isEmpty()) {
            log.warn("No chat history found for asset {}. AI Bot will not respond.", assetId);
            return;
        }

        // Filter last N for AI Context and map to String
        List<String> textHistory = historyObjs.stream()
                .skip(Math.max(0, historyObjs.size() - AI_CONTEXT_SIZE))
                .map(msg -> msg.getSender() + ": " + msg.getContent())
                .collect(Collectors.toList());
        
        log.info("Sending {} messages to AI context", textHistory.size());

        String aiResponse = gmsApiService.generateTrollResponse(textHistory);
        log.info("AI Response generated: {}", aiResponse);
        
        // Broadcast AI message
        ChatMessage.Response response = ChatMessage.Response.builder()
                .assetId(assetId)
                .content(aiResponse)
                .sender("🔥분탕봇🔥")
                .timestamp(LocalDateTime.now())
                .build();
        
        // Save AI message to history
        String key = CHAT_KEY_PREFIX + assetId;
        try {
            redisTemplate.opsForList().rightPush(key, response);
            redisTemplate.opsForList().trim(key, -MAX_HISTORY_SIZE, -1);
        } catch (Exception e) {
            log.error("Failed to save AI message to Redis", e);
        }

        messagingTemplate.convertAndSend("/topic/chat/" + assetId, response);
        log.info("AI response broadcasted to /topic/chat/{}", assetId);
    }
}
