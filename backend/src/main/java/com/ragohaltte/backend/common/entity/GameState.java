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

    public void update(Boolean isPlaying, LocalDate gameDate, Integer gameSpeed, LocalDate autoStopDate) {
        if (isPlaying != null)
            this.isPlaying = isPlaying;
        if (gameDate != null)
            this.gameDate = gameDate;
        if (gameSpeed != null)
            this.gameSpeed = gameSpeed;
        if (autoStopDate != null)
            this.autoStopDate = autoStopDate;
    }
}
