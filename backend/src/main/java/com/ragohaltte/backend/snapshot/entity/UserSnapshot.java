package com.ragohaltte.backend.snapshot.entity;

import com.ragohaltte.backend.common.entity.BaseTimeEntity;
import com.ragohaltte.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
@Builder
@Table(name = "user_snapshots",
       uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "month_count"}),
       indexes = {
           @Index(name = "idx_month_count", columnList = "month_count"),
           @Index(name = "idx_user_month", columnList = "user_id, month_count")
       })
public class UserSnapshot extends BaseTimeEntity {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false)
    private LocalDate monthCount; // 2023-05-01 convention for YYYY-MM

    @Column(precision = 19, scale = 2)
    private BigDecimal cashBalance;
    
    @Column(precision = 19, scale = 2)
    private BigDecimal stockValue;
    
    @Column(precision = 19, scale = 2)
    private BigDecimal totalAssets;
    
    @Column(precision = 20, scale = 4)  // Increased from 10 to 20 to handle extreme ROI values (e.g., 9900%)
    private BigDecimal monthlyProfitRate;
    @Column(name = "ranking")
    private Integer rank;
}
