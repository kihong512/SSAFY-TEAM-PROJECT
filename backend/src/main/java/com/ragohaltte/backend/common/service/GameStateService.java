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
    private static final LocalDate DEFAULT_START_DATE = LocalDate.of(2027, 12, 31);
    private static final int DEFAULT_SPEED = 26;

    @org.springframework.beans.factory.annotation.Value("${game.initial-balance:10000000}")
    private java.math.BigDecimal defaultInitialCapital;

    @org.springframework.beans.factory.annotation.Value("${game.ticket-price:1000000}")
    private java.math.BigDecimal defaultTicketPrice;

    @Transactional
    public GameState getOrCreateState() {
        GameState state = gameStateRepository.findById(STATE_ID)
                .orElseGet(() -> {
                    log.info("Initialized new GameState in DB");
                    return gameStateRepository.save(GameState.builder()
                            .id(STATE_ID)
                            .isPlaying(false)
                            .gameDate(DEFAULT_START_DATE)
                            .startDate(DEFAULT_START_DATE)
                            .gameSpeed(DEFAULT_SPEED)
                            .initialCapital(defaultInitialCapital)
                            .lotteryTicketPrice(defaultTicketPrice)
                            .build());
                });

        // [Self-Repair] DB 마이그레이션 등으로 인해 0원으로 초기화된 경우 복구
        boolean needSave = false;
        if (state.getInitialCapital() == null || state.getInitialCapital().compareTo(java.math.BigDecimal.ZERO) == 0) {
            state.updateSettings(defaultInitialCapital, state.getLotteryTicketPrice());
            needSave = true;
            log.warn("DYNA: Repaired Initial Capital to default {}", defaultInitialCapital);
        }
        if (state.getLotteryTicketPrice() == null
                || state.getLotteryTicketPrice().compareTo(java.math.BigDecimal.ZERO) == 0) {
            // updateSettings overwrites both, so be careful.
            // checking state.getInitialCapital() again in case it was just updated.
            state.updateSettings(state.getInitialCapital(), defaultTicketPrice);
            needSave = true;
            log.warn("DYNA: Repaired Lottery Ticket Price to default {}", defaultTicketPrice);
        }

        if (needSave) {
            gameStateRepository.save(state);
        }

        return state;
    }

    @Transactional
    public void updateState(Boolean isPlaying, LocalDate gameDate, Integer gameSpeed, LocalDate autoStopDate) {
        GameState state = getOrCreateState();
        state.update(isPlaying, gameDate, gameSpeed, autoStopDate, null);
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

    public java.math.BigDecimal getInitialCapital() {
        return getOrCreateState().getInitialCapital();
    }

    public java.math.BigDecimal getLotteryTicketPrice() {
        return getOrCreateState().getLotteryTicketPrice();
    }

    @Transactional
    public void updateSettings(java.math.BigDecimal initialCapital, java.math.BigDecimal lotteryTicketPrice) {
        GameState state = getOrCreateState();
        state.updateSettings(initialCapital, lotteryTicketPrice);
        gameStateRepository.save(state);
    }

    @Transactional
    public void scheduleLotteryPriceChange(java.math.BigDecimal price, Integer round) {
        GameState state = getOrCreateState();
        state.setScheduledLotteryTicketPrice(price);
        state.setScheduledLotteryRound(round);
        gameStateRepository.save(state);
    }

    @Transactional
    public void checkAndApplyScheduledPrice(Integer currentRoundNumber) {
        GameState state = getOrCreateState();
        if (state.getScheduledLotteryRound() != null &&
                state.getScheduledLotteryTicketPrice() != null &&
                currentRoundNumber >= state.getScheduledLotteryRound()) {

            log.info("Applying scheduled lottery price change: {} KRW from Round {}",
                    state.getScheduledLotteryTicketPrice(), state.getScheduledLotteryRound());

            state.setLotteryTicketPrice(state.getScheduledLotteryTicketPrice());
            // Clear schedule after proper application
            state.setScheduledLotteryTicketPrice(null);
            state.setScheduledLotteryRound(null);

            gameStateRepository.save(state);
        }
    }

    @Transactional(readOnly = true)
    public java.math.BigDecimal getScheduledLotteryTicketPrice() {
        return getOrCreateState().getScheduledLotteryTicketPrice();
    }

    @Transactional(readOnly = true)
    public LocalDate getStartDate() {
        GameState state = getOrCreateState();
        if (state.getStartDate() == null) {
            return DEFAULT_START_DATE;
        }
        return state.getStartDate();
    }

    @Transactional(readOnly = true)
    public Integer getScheduledLotteryRound() {
        return getOrCreateState().getScheduledLotteryRound();
    }

    @Transactional(readOnly = true)
    public java.math.BigDecimal getEffectivePrice(Integer roundNumber) {
        GameState state = getOrCreateState();
        if (state.getScheduledLotteryRound() != null &&
                state.getScheduledLotteryTicketPrice() != null &&
                roundNumber != null &&
                roundNumber >= state.getScheduledLotteryRound()) {
            return state.getScheduledLotteryTicketPrice();
        }
        return state.getLotteryTicketPrice();
    }

    @Transactional(readOnly = true)
    public Boolean isNoticeEnabled() {
        GameState state = getOrCreateState();
        return state.getNoticeEnabled() != null ? state.getNoticeEnabled() : true;
    }

    @Transactional
    public void setNoticeEnabled(Boolean enabled) {
        log.info("공지 시스템 상태 변경: {}", enabled);
        GameState state = getOrCreateState();
        state.setNoticeEnabled(enabled);
        gameStateRepository.save(state);
    }
}
