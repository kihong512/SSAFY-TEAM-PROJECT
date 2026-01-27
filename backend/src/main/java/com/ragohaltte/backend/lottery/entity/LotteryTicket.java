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
@Table(name = "lottery_tickets", uniqueConstraints = @UniqueConstraint(columnNames = { "round_id", "ticket_number" }))
public class LotteryTicket extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "round_id")
    private LotteryRound round;

    @Column(name = "round_number") // Keep for legacy/redundancy if needed, or mapping
    private Integer roundNumber;

    @Column(nullable = false)
    private Integer ticketNumber;

    @Column(nullable = false, precision = 20, scale = 2)
    private BigDecimal purchasePrice;

    private Boolean isWinner;

    @Builder
    public LotteryTicket(User user, LotteryRound round, Integer roundNumber,
            Integer ticketNumber, BigDecimal purchasePrice, Boolean isWinner) {
        this.user = user;
        this.round = round;
        this.roundNumber = roundNumber;
        this.ticketNumber = ticketNumber;
        this.purchasePrice = purchasePrice;
        this.isWinner = isWinner;
    }

    /**
     * Mark this ticket as winner
     */
    public void setWinner() {
        this.isWinner = true;
    }
}
