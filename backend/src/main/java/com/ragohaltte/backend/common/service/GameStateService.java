package com.ragohaltte.backend.common.service;

import com.ragohaltte.backend.common.entity.GameState;
import com.ragohaltte.backend.common.repository.GameStateRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Slf4j
@Service
@RequiredArgsConstructor
public class GameStateService {

    private final GameStateRepository gameStateRepository;
    private static final Long STATE_ID = 1L;
    private static final LocalDate DEFAULT_START_DATE = LocalDate.of(2023, 1, 1);
    private static final int DEFAULT_SPEED = 26;

    @Transactional
    public GameState getOrCreateState() {
        return gameStateRepository.findById(STATE_ID)
                .orElseGet(() -> {
                    log.info("Initialized new GameState in DB");
                    return gameStateRepository.save(GameState.builder()
                            .id(STATE_ID)
                            .isPlaying(false)
                            .gameDate(DEFAULT_START_DATE)
                            .gameSpeed(DEFAULT_SPEED)
                            .build());
                });
    }

    @Transactional
    public void updateState(Boolean isPlaying, LocalDate gameDate, Integer gameSpeed, LocalDate autoStopDate) {
        GameState state = getOrCreateState();
        state.update(isPlaying, gameDate, gameSpeed, autoStopDate);
        gameStateRepository.save(state);
    }

    @Transactional
    public void setPlaying(boolean isPlaying) {
        updateState(isPlaying, null, null, null);
    }

    @Transactional
    public void setGameDate(LocalDate date) {
        updateState(null, date, null, null);
    }

    @Transactional
    public void setGameSpeed(int speed) {
        updateState(null, null, speed, null);
    }

    @Transactional
    public void setAutoStopDate(LocalDate date) {
        updateState(null, null, null, date);
    }
}
