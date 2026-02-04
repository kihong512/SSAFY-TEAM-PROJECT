package com.ragohaltte.backend.lottery.entity;

import com.ragohaltte.backend.common.entity.BaseTimeEntity;
import com.ragohaltte.backend.user.entity.User;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
// import com.ragohaltte.backend.lottery.entity.LotteryRound; // Assuming class maps to this package

import java.math.BigDecimal;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "lottery_tickets")
public class LotteryTicket extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false)
    private String userNumbers; // "1,2,3,4,5"

    @Column(nullable = false)
    private String winningNumbers; // "10,11,12,13,14"

    @Column(name = "ranking", nullable = false)
    private Integer rank; // 1, 2, 3, 4, 0(None)

    @Column(nullable = false, precision = 20, scale = 2)
    private BigDecimal prizeAmount;

    @Column(nullable = false)
    private Boolean isClaimed; // Winner: false -> true, Loser: true by default

    @Column(name = "purchase_price", nullable = false, precision = 20, scale = 2)
    private BigDecimal purchasePrice;

    @Column(name = "ticket_number", nullable = false)
    private String ticketNumber;

    @Builder
    public LotteryTicket(User user, String userNumbers, String winningNumbers, 
                         Integer rank, BigDecimal prizeAmount, Boolean isClaimed,
                         BigDecimal purchasePrice, String ticketNumber) {
        this.user = user;
        this.userNumbers = userNumbers;
        this.winningNumbers = winningNumbers;
        this.rank = rank;
        this.prizeAmount = prizeAmount;
        this.isClaimed = isClaimed;
        this.purchasePrice = purchasePrice;
        this.ticketNumber = ticketNumber;
    }

    public void claim() {
        this.isClaimed = true;
    }
}
