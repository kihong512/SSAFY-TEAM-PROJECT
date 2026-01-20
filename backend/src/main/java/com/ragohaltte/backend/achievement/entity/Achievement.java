package com.ragohaltte.backend.achievement.entity;

import com.ragohaltte.backend.achievement.enums.AchievementRarity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "achievements")
public class Achievement {

    @Id
    @Column(length = 50)
    private String id; // e.g. "profit_god"

    @Column(nullable = false)
    private String name;

    private String description;
    private String icon; // Emoji

    @Enumerated(EnumType.STRING)
    private AchievementRarity rarity;

    @Column(precision = 20, scale = 2)
    private BigDecimal reward;
}
