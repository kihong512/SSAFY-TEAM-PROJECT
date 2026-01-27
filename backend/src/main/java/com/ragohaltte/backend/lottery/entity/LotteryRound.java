package com.ragohaltte.backend.lottery.entity;

import com.ragohaltte.backend.common.entity.BaseTimeEntity;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "lottery_rounds")
public class LotteryRound extends BaseTimeEntity {

    // 상금 비율 상수
    private static final BigDecimal PRIZE_RATE = BigDecimal.valueOf(0.5); // 50%

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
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

    private Long winnerTicketId;
    private Long winnerUserId;

    private Boolean prizeClaimed; // 당첨금 수령 여부

    @OneToMany(mappedBy = "round", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<LotteryTicket> tickets = new ArrayList<>();

    @Builder
    public LotteryRound(Integer roundNumber, Integer currentSequence, Integer targetSequence,
            BigDecimal unitPrice, BigDecimal totalPool, BigDecimal prizeAmount,
            BigDecimal burnAmount) {
        this.roundNumber = roundNumber;
        this.currentSequence = currentSequence;
        this.targetSequence = targetSequence;
        this.unitPrice = unitPrice;
        this.totalPool = totalPool;
        this.prizeAmount = prizeAmount;
        this.burnAmount = burnAmount;
        this.prizeClaimed = false;
    }

    // === 비즈니스 로직 메서드 ===

    /**
     * 티켓 번호 증가 (티켓 구매 시)
     */
    public void increaseSequence() {
        this.currentSequence++;
    }

    /**
     * 총 Pool에 금액 추가
     */
    public void addToPool(BigDecimal amount) {
        this.totalPool = this.totalPool.add(amount);
        // 상금은 항상 50%
        this.prizeAmount = this.totalPool.multiply(PRIZE_RATE);
    }

    /**
     * 추첨 완료 처리
     */
    public void finishRound(Long winnerTicketId, Long winnerUserId, BigDecimal prizeAmount, BigDecimal burnAmount) {
        this.winnerTicketId = winnerTicketId;
        this.winnerUserId = winnerUserId;
        this.prizeAmount = prizeAmount;
        this.burnAmount = burnAmount;
    }

    /**
     * 당첨금 수령 처리
     */
    public void claimPrize() {
        if (this.winnerTicketId == null) {
            throw new IllegalStateException("추첨이 완료되지 않은 라운드입니다.");
        }
        if (Boolean.TRUE.equals(this.prizeClaimed)) {
            throw new IllegalStateException("이미 수령한 당첨금입니다.");
        }
        this.prizeClaimed = true;
    }

    /**
     * 라운드가 활성 상태인지 확인
     */
    public boolean isActive() {
        return this.winnerTicketId == null && this.currentSequence < this.targetSequence;
    }

    /**
     * 라운드가 완료되었는지 확인
     */
    public boolean isFinished() {
        return this.winnerTicketId != null;
    }

    /**
     * [Self-Repair] 시퀀스 강제 동기화
     */
    public void updateSequence(int actualCount) {
        this.currentSequence = actualCount;
        this.prizeAmount = this.totalPool.multiply(PRIZE_RATE); // 상금 재계산
    }

    /**
     * 총 Pool 금액 설정 (Self-Correction 용)
     */
    public void setTotalPool(BigDecimal totalPool) {
        this.totalPool = totalPool;
    }
}