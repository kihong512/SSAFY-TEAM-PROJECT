package com.ragohaltte.backend.snapshot.entity;

import com.ragohaltte.backend.common.entity.BaseTimeEntity;
import com.ragohaltte.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "user_snapshots",
       uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "month_count"}))
public class UserSnapshot extends BaseTimeEntity {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false)
    private LocalDate monthCount; // 2023-05-01 convention for YYYY-MM

    private BigDecimal cashBalance;
    private BigDecimal stockValue;
    private BigDecimal totalAssets;
    private BigDecimal monthlyProfitRate;
    @Column(name = "ranking")
    private Integer rank;
}
