package com.ragohaltte.backend.common.socket;

import com.ragohaltte.backend.common.security.CustomUserDetails;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.security.Principal;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Component
public class ActiveUserManager {

    // Thread-safe Map: Principal Name (Username) -> User ID
    private final java.util.Map<String, Long> connectedUsers = new ConcurrentHashMap<>();

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectedEvent event) {
        Principal principal = event.getUser();
        if (principal instanceof UsernamePasswordAuthenticationToken) {
            CustomUserDetails userDetails = (CustomUserDetails) ((UsernamePasswordAuthenticationToken) principal).getPrincipal();
            String username = principal.getName();
            Long userId = userDetails.getId();
            connectedUsers.put(username, userId);
            log.info("USER CONNECTED: {} (ID={}) [Total Active: {}]", username, userId, connectedUsers.size());
        }
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        Principal principal = event.getUser();
        if (principal != null) {
            String username = principal.getName();
            connectedUsers.remove(username);
            log.info("USER DISCONNECTED: {} [Total Active: {}]", username, connectedUsers.size());
        }
    }

    public java.util.Map<String, Long> getConnectedUsers() {
        return connectedUsers;
    }
}
