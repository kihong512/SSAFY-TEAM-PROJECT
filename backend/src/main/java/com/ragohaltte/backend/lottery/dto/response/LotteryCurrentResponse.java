package com.ragohaltte.backend.lottery.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LotteryCurrentResponse {

    private Integer roundNumber;
    private Integer soldTickets; // currentSequence
    private Integer totalTickets; // targetSequence (100)
    private Integer ticketsRemaining; // 계산값
    private BigDecimal currentPool; // totalPool
    private BigDecimal prizeAmount; // prizeAmount (50%)
    private BigDecimal ticketPrice; // unitPrice
    private Integer totalParticipants; // 참가자 수
}