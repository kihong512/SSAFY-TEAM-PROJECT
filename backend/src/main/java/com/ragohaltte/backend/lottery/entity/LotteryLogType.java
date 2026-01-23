package com.ragohaltte.backend.lottery.entity;

/**
 * 복권 로그 타입
 */
public enum LotteryLogType {
    /**
     * 복권 구매
     */
    PURCHASE,

    /**
     * 추첨 (당첨)
     */
    DRAW,

    /**
     * 당첨금 수령
     */
    CLAIM
}
