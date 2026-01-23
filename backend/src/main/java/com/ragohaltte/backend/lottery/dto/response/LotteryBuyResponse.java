package com.ragohaltte.backend.lottery.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LotteryBuyResponse {

    private List<PurchasedTicket> purchasedTickets;
    private Integer ticketCount;
    private BigDecimal totalCost;
    private BigDecimal balance;
    private CurrentRound currentRound;
    private Boolean drawingTriggered;

    @JsonInclude(JsonInclude.Include.NON_NULL)
    private DrawingResult drawingResult;

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PurchasedTicket {
        private Long ticketId;
        private Integer roundNumber;
        private Integer ticketNumber;
    }

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CurrentRound {
        private Integer roundNumber;
        private Integer soldTickets;
        private Integer totalTickets;
        private Integer ticketsRemaining;
        private BigDecimal currentPool;
        private BigDecimal prizeAmount;
    }

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DrawingResult {
        private Integer winningTicketNumber;
        private String winnerNickname;
        private Boolean isMyWin;
    }
}