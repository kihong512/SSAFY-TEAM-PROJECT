package com.ragohaltte.backend.lottery.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LotteryMyTicketsResponse {

    private Integer currentRoundNumber;
    private Integer myTicketCount;
    private List<MyTicket> tickets;

    @Getter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MyTicket {
        private Long ticketId;
        private Integer roundNumber;
        private Integer ticketNumber;
        private BigDecimal purchasePrice;
        private LocalDateTime purchaseTime;
        private Boolean isWinner;
    }
}