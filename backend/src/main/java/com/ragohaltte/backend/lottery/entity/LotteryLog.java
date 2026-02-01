package com.ragohaltte.backend.lottery.entity;

import com.ragohaltte.backend.common.entity.BaseTimeEntity;
import com.ragohaltte.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "lottery_logs")
public class LotteryLog extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    private Integer roundNumber;
    private BigDecimal prizeAmount;
    private Integer ticketCount;

    // Total tickets involved in this action (e.g. 100 on draw)
    private Integer totalTickets;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20, columnDefinition = "VARCHAR(20)")
    private LotteryLogType type;

    @Builder
    public LotteryLog(User user, Integer roundNumber, BigDecimal prizeAmount,
            Integer ticketCount, Integer totalTickets, LotteryLogType type) {
        this.user = user;
        this.roundNumber = roundNumber;
        this.prizeAmount = prizeAmount;
        this.ticketCount = ticketCount;
        this.totalTickets = totalTickets;
        this.type = type;
    }
}
