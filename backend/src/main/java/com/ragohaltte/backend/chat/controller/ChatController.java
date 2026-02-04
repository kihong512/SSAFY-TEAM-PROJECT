package com.ragohaltte.backend.chat.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import com.ragohaltte.backend.chat.dto.ChatMessage;
import java.util.List;
import java.util.Map;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
@Tag(name = "Chat API", description = "종목 채팅 및 AI 봇 메시지 API")
public class ChatController {

    private final SimpMessagingTemplate messagingTemplate;
    private final com.ragohaltte.backend.chat.service.ChatService chatService;

    @MessageMapping("/chat/send")
    public void sendMessage(@Payload ChatMessage.Request message) {
        // Limit content to 50 characters
        if (message.getContent() != null && message.getContent().length() > 50) {
            throw new IllegalArgumentException("메시지는 50자를 초과할 수 없습니다.");
        }

        // Save to Redis
        chatService.saveMessage(message.getAssetId(), message);
        
        ChatMessage.Response response = ChatMessage.Response.builder()
                .assetId(message.getAssetId())
                .content(message.getContent())
                .sender(message.getNickname()) // Use nickname from payload
                .timestamp(java.time.LocalDateTime.now())
                .build();
        
        // Broadcast to specific asset channel
        messagingTemplate.convertAndSend("/topic/chat/" + message.getAssetId(), response);
        
        // Randomly trigger AI Bot (20% chance)
        if (java.util.concurrent.ThreadLocalRandom.current().nextDouble() < 0.2) {
            chatService.triggerAiBot(message.getAssetId());
        }
    }

    @GetMapping("/stocks/{assetId}/messages")
    @Operation(summary = "채팅 히스토리 조회", description = "종목 채팅방의 이전 메시지를 조회합니다.")
    public ResponseEntity<List<ChatMessage.Response>> getChatHistory(
            @PathVariable Long assetId,
            @RequestParam(required = false) String before,
            @RequestParam(required = false, defaultValue = "50") Integer limit
    ) {
        return ResponseEntity.ok(chatService.getChatHistory(assetId));
    }

    @PostMapping("/ai-bot/trigger")
    @Operation(summary = "AI 봇 메시지 생성", description = "특정 종목에 대한 AI 봇 메시지를 수동으로 생성합니다.")
    public ResponseEntity<?> triggerAiBot(@RequestBody Map<String, Long> request) {
        Long assetId = request.get("assetId");
        if (assetId == null) {
            return ResponseEntity.badRequest().body("assetId is required");
        }
        chatService.triggerAiBot(assetId);
        return ResponseEntity.ok("AI Bot Triggered");
    }
    @org.springframework.messaging.handler.annotation.MessageExceptionHandler
    public void handleException(IllegalArgumentException e, java.security.Principal principal) {
        if (principal != null) {
            // Send error message to the specific user who caused the error
            messagingTemplate.convertAndSendToUser(
                principal.getName(), 
                "/queue/errors", 
                java.util.Map.of(
                    "message", e.getMessage(),
                    "timestamp", java.time.LocalDateTime.now()
                )
            );
        }
    }
}
