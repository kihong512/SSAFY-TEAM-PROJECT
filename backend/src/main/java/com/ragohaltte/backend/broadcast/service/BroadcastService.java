package com.ragohaltte.backend.broadcast.service;

import com.ragohaltte.backend.broadcast.dto.request.*;
import com.ragohaltte.backend.broadcast.dto.response.*;

public interface BroadcastService {

    // === 방송 관리 ===

    /**
     * 방송 시작
     */
    StartBroadcastResponse startBroadcast(StartBroadcastRequest request);

    /**
     * 방송 종료
     */
    void stopBroadcast(StopBroadcastRequest request);

    /**
     * 방송 페이지 접근 정보 조회 (본인 여부 + 방송 상태 + 토큰)
     */
    BroadcastInfoResponse getBroadcastInfo(String nickname, Integer currentUserId);

    /**
     * 방송 상태 조회
     */
    BroadcastStatusResponse getBroadcastStatus(String nickname);

    /**
     * 해당 유저가 방송 중인지 확인
     */
    boolean isUserBroadcasting(Integer userId);

    // === 시청자 관리 ===

    /**
     * 시청자 입장 (카운트 증가)
     */
    void viewerJoin(String broadcasterNickname, String viewerNickname);

    /**
     * 시청자 퇴장 (카운트 감소)
     */
    void viewerLeave(String broadcasterNickname, String viewerNickname);

    // === Agora 토큰 관리 ===

    /**
     * Agora RTC 토큰 생성
     */
    AgoraTokenResponse generateToken(AgoraTokenRequest request);

    /**
     * Agora 토큰 갱신
     */
    AgoraTokenResponse refreshToken(AgoraTokenRequest request);

    // === Heartbeat 관리 ===

    /**
     * 방송자 heartbeat 갱신 (30초마다 호출)
     */
    void updateHeartbeat(String nickname);

    /**
     * 타임아웃된 방송 자동 종료 (스케줄러에서 호출)
     */
    void cleanupTimedOutBroadcasts();
}