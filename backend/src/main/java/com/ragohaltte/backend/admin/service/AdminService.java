package com.ragohaltte.backend.admin.service;

import com.ragohaltte.backend.common.scheduler.GameScheduler;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import com.ragohaltte.backend.user.dto.UserResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final GameScheduler gameScheduler;
    private final UserRepository userRepository;

    // --- Game Control ---
    public void startGame() {
        gameScheduler.startGame();
    }

    public void stopGame() {
        gameScheduler.stopGame();
    }

    public void resumeGame() {
        gameScheduler.startGame(); // Using start as resume per logic
    }

    public Map<String, Object> getGameStatus() {
        return gameScheduler.getStatus();
    }

    public void setAutoStopDate(LocalDate date) {
        gameScheduler.setAutoStopDate(date);
    }

    public void setGameDate(LocalDate date) {
        gameScheduler.setGameDate(date);
    }

    // --- User Management ---
    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(UserResponse::from)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public UserResponse getUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        return UserResponse.from(user);
    }

    @Transactional
    public void banUser(Long userId) {
        softDeleteUser(userId);
    }

    @Transactional
    public void softDeleteUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        user.ban(); // isDeleted = true
    }

    @Transactional
    public void hardDeleteUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        userRepository.delete(user);
    }
}
