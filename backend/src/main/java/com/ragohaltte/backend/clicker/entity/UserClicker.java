package com.ragohaltte.backend.clicker.entity;

import com.ragohaltte.backend.common.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "user_clicker")
public class UserClicker extends BaseTimeEntity {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(nullable = false)
    private Integer clickLevel;

    @Column(nullable = false)
    private Long totalClicks;

    private LocalDateTime lastSyncedAt;

    @Builder
    public UserClicker(Long userId, Integer clickLevel, Long totalClicks) {
        this.userId = userId;
        this.clickLevel = clickLevel != null ? clickLevel : 1;
        this.totalClicks = totalClicks != null ? totalClicks : 0L;
        this.lastSyncedAt = LocalDateTime.now();
    }

    public void update(Integer clickLevel, Long addedClicks) {
        if (clickLevel != null) {
            this.clickLevel = clickLevel;
        }
        this.totalClicks += addedClicks;
        this.lastSyncedAt = LocalDateTime.now();
    }
}
