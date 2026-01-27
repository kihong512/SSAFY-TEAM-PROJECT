package com.ragohaltte.backend.notice.repository;

import com.ragohaltte.backend.notice.entity.Notice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NoticeRepository extends JpaRepository<Notice, Long> {
    
    /**
     * 활성화된 공지사항만 조회 (최신순)
     */
    List<Notice> findByIsActiveTrueOrderByCreatedAtDesc();
    
    /**
     * 전체 공지사항 조회 (최신순)
     */
    List<Notice> findAllByOrderByCreatedAtDesc();
}
