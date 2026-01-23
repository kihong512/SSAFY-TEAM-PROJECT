package com.ragohaltte.backend.common.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws/ragohaltte") // WebSocket connection endpoint
                .setAllowedOriginPatterns("*") // Allow all origins (CORS)
                .withSockJS(); // Fallback for browsers without WebSocket support
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // Prefix for messages sent FROM client to server
        registry.setApplicationDestinationPrefixes("/app");
        
        // Prefix for messages sent FROM server to client (Subscribe)
        registry.enableSimpleBroker("/topic", "/queue");
    }
}
