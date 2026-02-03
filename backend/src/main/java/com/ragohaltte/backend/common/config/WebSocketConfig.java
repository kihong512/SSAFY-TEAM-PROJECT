package com.ragohaltte.backend.common.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketTransportRegistration;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws/ragohaltte") // WebSocket connection endpoint
                .setAllowedOriginPatterns("http://localhost:*", "http://127.0.0.1:*", "https://i14b203.p.ssafy.io") // CORS: 프로덕션 도메인만 허용
                .withSockJS(); // Fallback for browsers without WebSocket support
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // Prefix for messages sent FROM client to server
        registry.setApplicationDestinationPrefixes("/app");
        
        // Prefix for messages sent FROM server to client (Subscribe)
        registry.enableSimpleBroker("/topic", "/queue");
    }

    @Override
    public void configureWebSocketTransport(WebSocketTransportRegistration registration) {
        // WebSocket 성능 최적화 설정
        registration
                .setMessageSizeLimit(512 * 1024)        // 메시지 크기 제한: 512KB
                .setSendTimeLimit(20 * 1000)             // 전송 타임아웃: 20초
                .setSendBufferSizeLimit(512 * 1024);     // 전송 버퍼 크기: 512KB
    }
}
