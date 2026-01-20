package com.ragohaltte.backend.user.service;

import com.ragohaltte.backend.common.security.JwtTokenProvider;
import com.ragohaltte.backend.user.dto.UserResponse;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final JwtTokenProvider jwtTokenProvider;

    @Transactional
    public UserResponse guestLogin() {
        // 1. Generate new Guest ID
        String guestId = UUID.randomUUID().toString();
        
        // 2. Create Guest User
        // Nickname format: Guest_ShortUuid
        String nickname = "Guest_" + guestId.substring(0, 8);
        
        User guestUser = User.builder()
                .guestIdentifier(guestId)
                .nickname(nickname)
                .build();
        
        userRepository.save(guestUser);

        // 3. Generate Token
        String token = jwtTokenProvider.createGuestToken(guestId);

        return UserResponse.from(guestUser, token);
    }
}
