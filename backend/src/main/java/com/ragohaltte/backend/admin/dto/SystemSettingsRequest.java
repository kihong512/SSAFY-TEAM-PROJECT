package com.ragohaltte.backend.admin.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class SystemSettingsRequest {
    private BigDecimal initialCapital;
    private BigDecimal lotteryTicketPrice;

    // Scheduling fields
    private BigDecimal scheduledLotteryTicketPrice;
    private Integer scheduledLotteryRound;

    private Boolean noticeEnabled;
}
