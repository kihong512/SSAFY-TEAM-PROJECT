package com.ragohaltte.backend.broadcast.entity;

import com.ragohaltte.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "stream_logs")
public class StreamLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    private String title;

    // WebRTC & Stream Info
    private String streamKey;

    // Performance
    @Column(precision = 5, scale = 2)
    private BigDecimal boostRate;

    // Viewers
    private Integer totalViewers; // Max or Accumulated unique viewers
    private Integer peakViewers;

    @Column(precision = 20, scale = 2)
    private BigDecimal totalBoostEarned;

    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private Long durationSeconds;
    private Boolean isProcessed;

    // === Builder 생성자 추가 ===
    @Builder
    public StreamLog(User user, String title, String streamKey, BigDecimal boostRate,
            Integer totalViewers, Integer peakViewers, BigDecimal totalBoostEarned,
            LocalDateTime startTime, Boolean isProcessed) {
        this.user = user;
        this.title = title;
        this.streamKey = streamKey;
        this.boostRate = boostRate;
        this.totalViewers = totalViewers;
        this.peakViewers = peakViewers;
        this.totalBoostEarned = totalBoostEarned;
        this.startTime = startTime;
        this.isProcessed = isProcessed;
    }

    // === 방송 종료 시 업데이트 메서드 ===
    public void updateEndInfo(LocalDateTime endTime, Long durationSeconds,
            Integer totalViewers, Integer peakViewers,
            BigDecimal totalBoostEarned) {
        this.endTime = endTime;
        this.durationSeconds = durationSeconds;
        this.totalViewers = totalViewers;
        this.peakViewers = peakViewers;
        this.totalBoostEarned = totalBoostEarned;
    }

    // === 처리 완료 표시 ===
    public void markAsProcessed() {
        this.isProcessed = true;
    }
}