package com.ragohaltte.backend.notice.controller;

import com.ragohaltte.backend.notice.dto.NoticeRequest;
import com.ragohaltte.backend.notice.dto.NoticeResponse;
import com.ragohaltte.backend.notice.service.NoticeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notices")
@RequiredArgsConstructor
@Tag(name = "Notice API", description = "공지사항 관리 API")
public class NoticeController {

    private final NoticeService noticeService;

    @GetMapping
    @Operation(summary = "공지사항 목록 조회", description = "공지사항 목록을 조회합니다.")
    public ResponseEntity<List<NoticeResponse>> getNotices(
            @RequestParam(required = false, defaultValue = "false") Boolean activeOnly) {
        // 관리자는 항상 모든 공지를 볼 수 있음 (시스템 설정 무관)
        if (isAdmin()) {
            return ResponseEntity.ok(noticeService.getAllNotices());
        }

        // 일반 유저는 무조건 활성화된 공지만 조회 (시스템 토글 확인)
        return ResponseEntity.ok(noticeService.getActiveNotices());
    }

    @GetMapping("/{noticeId}")
    @Operation(summary = "공지사항 상세 조회", description = "특정 공지사항의 상세 정보를 조회합니다.")
    public ResponseEntity<NoticeResponse> getNoticeDetail(@PathVariable Long noticeId) {
        NoticeResponse notice = noticeService.getNotice(noticeId);
        return ResponseEntity.ok(notice);
    }

    @PostMapping
    @Operation(summary = "공지사항 생성 (ADMIN)", description = "관리자 권한으로 공지사항을 생성합니다.")
    public ResponseEntity<NoticeResponse> createNotice(@RequestBody NoticeRequest request) {
        // Get current user from security context (관리자 권한은 SecurityConfig에서 처리됨)
        Long authorId = getCurrentUserId();
        NoticeResponse notice = noticeService.createNotice(request, authorId);
        return ResponseEntity.ok(notice);
    }

    @PutMapping("/{noticeId}")
    @Operation(summary = "공지사항 수정 (ADMIN)", description = "관리자 권한으로 공지사항을 수정합니다.")
    public ResponseEntity<NoticeResponse> updateNotice(
            @PathVariable Long noticeId,
            @RequestBody NoticeRequest request) {
        NoticeResponse notice = noticeService.updateNotice(noticeId, request);
        return ResponseEntity.ok(notice);
    }

    @DeleteMapping("/{noticeId}")
    @Operation(summary = "공지사항 삭제 (ADMIN)", description = "관리자 권한으로 공지사항을 삭제합니다.")
    public ResponseEntity<Void> deleteNotice(@PathVariable Long noticeId) {
        noticeService.deleteNotice(noticeId);
        return ResponseEntity.ok().build();
    }

    /**
     * 현재 인증된 사용자 ID 가져오기
     */
    private Long getCurrentUserId() {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication != null) {
                Object principal = authentication.getPrincipal();

                if (principal instanceof com.ragohaltte.backend.common.security.CustomUserDetails) {
                    return ((com.ragohaltte.backend.common.security.CustomUserDetails) principal).getId();
                } else if (principal instanceof String) {
                    return Long.parseLong((String) principal);
                }
            }
        } catch (Exception e) {
            // 인증 정보가 없거나 파싱 실패 시 null 반환
        }
        return null;
    }

    /**
     * 현재 사용자가 관리자인지 확인
     */
    private boolean isAdmin() {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication != null && authentication.getAuthorities() != null) {
                return authentication.getAuthorities().stream()
                        .anyMatch(grantedAuthority -> grantedAuthority.getAuthority().equals("ROLE_ADMIN"));
            }
        } catch (Exception e) {
            // 인증 정보 확인 실패 시 false 반환
        }
        return false;
    }
}
