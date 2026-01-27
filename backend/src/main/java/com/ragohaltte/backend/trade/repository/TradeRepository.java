package com.ragohaltte.backend.trade.repository;

import com.ragohaltte.backend.trade.entity.Trade;
import com.ragohaltte.backend.user.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface TradeRepository extends JpaRepository<Trade, Long> {
    
    /**
     * 사용자별 거래 내역 조회 (최신순)
     */
    List<Trade> findByUserOrderByCreatedAtDesc(User user);
    
    /**
     * 사용자별 거래 내역 조회 (페이징)
     */
    Page<Trade> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);
    
    /**
     * 특정 기간 거래 내역 조회
     */
    List<Trade> findByUserAndCreatedAtBetweenOrderByCreatedAtDesc(
        User user, 
        LocalDateTime start, 
        LocalDateTime end
    );
}
