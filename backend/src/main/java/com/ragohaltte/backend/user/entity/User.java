package com.ragohaltte.backend.user.entity;

import com.ragohaltte.backend.common.entity.BaseTimeEntity;
import com.ragohaltte.backend.user.enums.UserRole;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "users")
public class User extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String nickname;

    @Column(unique = true, length = 50)
    private String loginId;

    private String password;

    @Enumerated(EnumType.STRING)
    private UserRole role;

    @Column(length = 50)
    private String guestIdentifier;

    @Column(unique = true, length = 100)
    private String email;

    private Boolean emailVerified;

    @Column(precision = 20, scale = 2, nullable = false)
    private BigDecimal totalBalance;

    @Column(precision = 5, scale = 4)
    private BigDecimal commissionRate;

    @Column(precision = 20, scale = 2)
    private BigDecimal initialBalance; // 가입 시 초기 자금 (ROI 계산용)

    @Column(precision = 20, scale = 2)
    private BigDecimal lotteryWinnings = BigDecimal.ZERO; // 복권 당첨금 누적 (ROI 계산 제외용)

    private Integer currentRank;
    private Boolean canStream;

    // Streaming stats
    private Long totalStreamTimeSeconds;
    private Boolean isStreaming;

    private Boolean isDeleted = false;
    private LocalDateTime lastLoginAt;

    @Builder
    public User(String nickname, String loginId, String password, String guestIdentifier, String email,
            BigDecimal initialBalance) {
        this.nickname = nickname;
        this.loginId = loginId;
        this.password = password;
        this.guestIdentifier = guestIdentifier;
        this.email = email;
        this.emailVerified = false;
        this.role = (loginId != null) ? UserRole.USER : UserRole.GUEST;
        this.emailVerified = false;
        this.role = (loginId != null) ? UserRole.USER : UserRole.GUEST;
        // [Fixed] No hardcoded default here. Use passed value.
        // If null, it remains null (or handler should ensure not null)
        this.totalBalance = (initialBalance != null) ? initialBalance : BigDecimal.ZERO;
        this.initialBalance = this.totalBalance; // 초기 자금 기록
        this.commissionRate = new BigDecimal("0.0015");
        this.canStream = true; // 모든 사용자 방송 가능
        this.totalStreamTimeSeconds = 0L;
        this.isStreaming = false;
        this.isDeleted = false;
    }

    public void deposit(BigDecimal amount) {
        this.totalBalance = this.totalBalance.add(amount);
    }

    public void withdraw(BigDecimal amount) {
        if (this.totalBalance.compareTo(amount) < 0)
            throw new IllegalArgumentException("잔액 부족");
        this.totalBalance = this.totalBalance.subtract(amount);
    }

    public void startStream() {
        this.isStreaming = true;
    }

    public void endStream(Long duration) {
        this.isStreaming = false;
        this.totalStreamTimeSeconds += duration;
    }

    public void ban() {
        this.isDeleted = true;
    }

    public void updateBalance(BigDecimal newBalance) {
        this.totalBalance = newBalance;
    }

    /**
     * Admin 전용: 잔액 추가 (ROI 유지를 위해 initialBalance도 함께 증가)
     * 
     * @param amount 추가할 금액 (양수 또는 음수)
     */
    public void addBalance(BigDecimal amount) {
        this.totalBalance = this.totalBalance.add(amount);
        this.initialBalance = this.initialBalance.add(amount);
    }

    /**
     * Admin 전용: 현금만 추가 (initialBalance는 변경하지 않음, ROI 증가)
     * 
     * @param amount 추가할 금액 (양수 또는 음수)
     */
    public void depositCash(BigDecimal amount) {
        this.totalBalance = this.totalBalance.add(amount);
    }

    /**
     * 복권 당첨금 입금 (ROI 계산에서 제외하기 위해 별도 추적)
     * 
     * @param amount 복권 당첨금 (양수)
     */
    public void depositLotteryWinnings(BigDecimal amount) {
        this.totalBalance = this.totalBalance.add(amount);
        if (this.lotteryWinnings == null) {
            this.lotteryWinnings = BigDecimal.ZERO;
        }
        this.lotteryWinnings = this.lotteryWinnings.add(amount);
    }

    public BigDecimal getInitialBalance() {
        // [Fixed] Return actual value. If null, return 0 or handle upstream.
        return (this.initialBalance != null) ? this.initialBalance : BigDecimal.ZERO;
    }

    public BigDecimal getLotteryWinnings() {
        return (this.lotteryWinnings != null) ? this.lotteryWinnings : BigDecimal.ZERO;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public void verifyEmail(String email) {
        // [Ghost Account Prevention] Do NOT set email here to avoid locking it before
        // full signup
        // this.email = email;
        this.emailVerified = true;
    }

    public void upgradeToRegularUser(String loginId, String encodedPassword, String nickname, String email) {
        if (this.role != UserRole.GUEST) {
            throw new IllegalStateException("Only GUEST users can be upgraded");
        }
        if (!Boolean.TRUE.equals(this.emailVerified)) {
            throw new IllegalStateException("Email must be verified first");
        }

        this.loginId = loginId;
        this.password = encodedPassword;
        this.nickname = nickname;
        this.email = email; // [Fixed] Set email only upon full upgrade
        this.role = UserRole.USER;
        this.guestIdentifier = null; // 게스트 식별자 제거
    }

    public void updateNickname(String nickname) {
        this.nickname = nickname;
    }

    public void updatePassword(String encodedPassword) {
        this.password = encodedPassword;
    }

    public void updateCanStream(boolean canStream) {
        this.canStream = canStream;
    }

    /**
     * ROI 계산 (커스텀 현재 자산 기준, 복권 당첨금 제외)
     * 
     * @param currentBalance 현재 총 자산 (잔액 + 주식 등)
     * @return ROI (소수점 4자리, %)
     */
    public BigDecimal calculateROI(BigDecimal currentBalance) {
        BigDecimal initialBal = getInitialBalance();

        // 복권 당첨금 제외
        BigDecimal adjustedBalance = currentBalance.subtract(getLotteryWinnings());

        if (adjustedBalance == null || initialBal.compareTo(BigDecimal.ZERO) == 0) {
            return BigDecimal.ZERO;
        }

        BigDecimal profit = adjustedBalance.subtract(initialBal);
        return profit.divide(initialBal, 4, java.math.RoundingMode.HALF_UP)
                .multiply(BigDecimal.valueOf(100))
                .setScale(4, java.math.RoundingMode.HALF_UP);
    }

    // --- Relationships for Hard Delete (Cascade) ---
    @OneToMany(mappedBy = "user", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private java.util.List<com.ragohaltte.backend.holding.entity.Holding> holdings = new java.util.ArrayList<>();

    @OneToMany(mappedBy = "user", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private java.util.List<com.ragohaltte.backend.trade.entity.Trade> trades = new java.util.ArrayList<>();

    @OneToMany(mappedBy = "user", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private java.util.List<com.ragohaltte.backend.achievement.entity.UserAchievement> achievements = new java.util.ArrayList<>();

    @OneToMany(mappedBy = "user", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private java.util.List<com.ragohaltte.backend.broadcast.entity.StreamLog> streamLogs = new java.util.ArrayList<>();

    @OneToMany(mappedBy = "user", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private java.util.List<com.ragohaltte.backend.snapshot.entity.UserSnapshot> snapshots = new java.util.ArrayList<>();

    @OneToMany(mappedBy = "user", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private java.util.List<com.ragohaltte.backend.lottery.entity.LotteryTicket> lotteryTickets = new java.util.ArrayList<>();

    @OneToMany(mappedBy = "user", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private java.util.List<com.ragohaltte.backend.lottery.entity.LotteryLog> lotteryLogs = new java.util.ArrayList<>();
}
