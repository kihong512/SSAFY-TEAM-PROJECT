package com.ragohaltte.backend.lottery.entity;

import com.ragohaltte.backend.common.entity.BaseTimeEntity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "lottery_rounds")
public class LotteryRound extends BaseTimeEntity {
    
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Integer roundNumber;

    private Integer currentSequence;
    private Integer targetSequence; // Default 100
    
    @Column(precision = 20, scale = 2)
    private BigDecimal unitPrice;

    @Column(precision = 20, scale = 2)
    private BigDecimal totalPool;

    @Column(precision = 20, scale = 2)
    private BigDecimal prizeAmount;

    @Column(precision = 20, scale = 2)
    private BigDecimal burnAmount;

    // ACTIVE, DRAWING, FINISHED
    private String status;
    
    private Long winnerTicketId;
    private Long winnerUserId;
}
