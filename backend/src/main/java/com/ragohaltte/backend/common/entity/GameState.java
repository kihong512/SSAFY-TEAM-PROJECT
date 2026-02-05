package com.ragohaltte.backend.common.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "game_state")
public class GameState {

    @Id
    @Column(name = "id")
    private Long id; // Always 1

    @Column(name = "is_playing", nullable = false)
    private Boolean isPlaying;

    @Column(name = "game_date", nullable = false)
    private LocalDate gameDate;

    @Column(name = "game_speed", nullable = false)
    private Integer gameSpeed;

    @Column(name = "auto_stop_date")
    private LocalDate autoStopDate;

    // System Settings
    @Column(name = "initial_capital", nullable = false)
    @Builder.Default
    private java.math.BigDecimal initialCapital = new java.math.BigDecimal("10000000"); // Default 10M

    @Column(name = "lottery_ticket_price", nullable = false)
    @Builder.Default
    private java.math.BigDecimal lotteryTicketPrice = new java.math.BigDecimal("5000"); // Default 5000

    @Column(name = "scheduled_lottery_ticket_price")
    private java.math.BigDecimal scheduledLotteryTicketPrice;

    @Column(name = "scheduled_lottery_round")
    private Integer scheduledLotteryRound;

    @Column(name = "notice_enabled")
    @Builder.Default
    private Boolean noticeEnabled = true;

    @Column(name = "start_date")
    private LocalDate startDate;

    public void update(Boolean isPlaying, LocalDate gameDate, Integer gameSpeed, LocalDate autoStopDate,
            LocalDate startDate) {
        if (isPlaying != null)
            this.isPlaying = isPlaying;
        if (gameDate != null)
            this.gameDate = gameDate;
        if (gameSpeed != null)
            this.gameSpeed = gameSpeed;
        if (autoStopDate != null)
            this.autoStopDate = autoStopDate;
        if (startDate != null)
            this.startDate = startDate;
    }

    public void updateSettings(java.math.BigDecimal initialCapital, java.math.BigDecimal lotteryTicketPrice) {
        if (initialCapital != null)
            this.initialCapital = initialCapital;
        if (lotteryTicketPrice != null)
            this.lotteryTicketPrice = lotteryTicketPrice;
    }
}
