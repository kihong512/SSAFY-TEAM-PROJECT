package com.ragohaltte.backend.notice.service;

import com.ragohaltte.backend.notice.dto.NoticeRequest;
import com.ragohaltte.backend.notice.dto.NoticeResponse;
import com.ragohaltte.backend.notice.entity.Notice;
import com.ragohaltte.backend.notice.repository.NoticeRepository;
import com.ragohaltte.backend.user.entity.User;
import com.ragohaltte.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ragohaltte.backend.common.service.GameStateService;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NoticeService {

    private final NoticeRepository noticeRepository;
    private final UserRepository userRepository;
    private final GameStateService gameStateService;

    /**
     * 전체 공지사항 목록 조회 (최신순)
     */
    public List<NoticeResponse> getAllNotices() {
        return noticeRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(NoticeResponse::from)
                .collect(Collectors.toList());
    }

    /**
     * 활성화된 공지사항만 조회
     */
    public List<NoticeResponse> getActiveNotices() {
        if (!gameStateService.isNoticeEnabled()) {
            return Collections.emptyList();
        }
        return noticeRepository.findByIsActiveTrueOrderByCreatedAtDesc()
                .stream()
                .map(NoticeResponse::from)
                .collect(Collectors.toList());
    }

    /**
     * 특정 공지사항 조회
     */
    public NoticeResponse getNotice(Long noticeId) {
        Notice notice = noticeRepository.findById(noticeId)
                .orElseThrow(() -> new RuntimeException("공지사항을 찾을 수 없습니다."));
        return NoticeResponse.from(notice);
    }

    /**
     * 공지사항 생성
     */
    @Transactional
    public NoticeResponse createNotice(NoticeRequest request, Long authorId) {
        User author = userRepository.findById(authorId).orElse(null);

        Notice notice = Notice.builder()
                .title(request.getTitle())
                .content(request.getContent())
                .author(author)
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();

        Notice savedNotice = noticeRepository.save(notice);
        return NoticeResponse.from(savedNotice);
    }

    /**
     * 공지사항 수정
     */
    @Transactional
    public NoticeResponse updateNotice(Long noticeId, NoticeRequest request) {
        Notice notice = noticeRepository.findById(noticeId)
                .orElseThrow(() -> new RuntimeException("공지사항을 찾을 수 없습니다."));

        notice.update(request.getTitle(), request.getContent());

        if (request.getIsActive() != null) {
            if (request.getIsActive()) {
                notice.activate();
            } else {
                notice.deactivate();
            }
        }

        return NoticeResponse.from(notice);
    }

    /**
     * 공지사항 삭제
     */
    @Transactional
    public void deleteNotice(Long noticeId) {
        if (!noticeRepository.existsById(noticeId)) {
            throw new RuntimeException("공지사항을 찾을 수 없습니다.");
        }
        noticeRepository.deleteById(noticeId);
    }
}
