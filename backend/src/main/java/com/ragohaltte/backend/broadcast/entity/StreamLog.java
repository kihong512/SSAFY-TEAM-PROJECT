package com.ragohaltte.backend.broadcast.entity;

import com.ragohaltte.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "stream_logs")
public class StreamLog {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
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
}
