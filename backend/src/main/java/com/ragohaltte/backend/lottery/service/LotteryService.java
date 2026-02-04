package com.ragohaltte.backend.lottery.service;

import com.ragohaltte.backend.lottery.dto.request.LotteryBuyRequest;
import com.ragohaltte.backend.lottery.dto.response.*;

public interface LotteryService {

    /**
     * 로또 5/30 즉석 복권 구매 (단건 - 번호 지정)
     */
    LotteryBuyResponse buyTickets(Long userId, LotteryBuyRequest request);



    /**
     * Get purchasing history for the user.
     * @param userId User ID
     * @return List of tickets purchased by the user
     */
    LotteryMyTicketsResponse getMyTickets(Long userId);

    /**
     * Claim all unclaimed winning prizes for the user.
     * @param userId User ID
     * @return Claim result
     */
    LotteryClaimResponse claimPrizes(Long userId);
    


    /**
     * Get current lottery ticket price.
     */
    java.math.BigDecimal getTicketPrice();

    /**
     * Update lottery ticket price (Admin).
     */
    void updateTicketPrice(java.math.BigDecimal price);

}

