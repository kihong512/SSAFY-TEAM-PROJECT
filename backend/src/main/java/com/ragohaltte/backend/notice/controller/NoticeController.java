package com.ragohaltte.backend.notice.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notices")
@RequiredArgsConstructor
@Tag(name = "Notice API", description = "공지사항 관리 API")
public class NoticeController {

    // private final NoticeService noticeService;

    @GetMapping
    @Operation(summary = "공지사항 목록 조회", description = "공지사항 목록을 조회합니다.")
    public ResponseEntity<?> getNotices(
            @RequestParam(required = false, defaultValue = "true") Boolean isActive,
            @RequestParam(required = false, defaultValue = "1") Integer page,
            @RequestParam(required = false, defaultValue = "10") Integer limit
    ) {
        return ResponseEntity.ok("TODO: 공지사항 목록 반환");
    }

    @GetMapping("/{noticeId}")
    @Operation(summary = "공지사항 상세 조회", description = "특정 공지사항의 상세 정보를 조회합니다.")
    public ResponseEntity<?> getNoticeDetail(@PathVariable Long noticeId) {
        return ResponseEntity.ok("TODO: 공지사항 상세 반환");
    }

    @PostMapping
    @Operation(summary = "공지사항 생성 (ADMIN)", description = "관리자 권한으로 공지사항을 생성합니다.")
    public ResponseEntity<?> createNotice(@RequestBody Object request) {
        return ResponseEntity.ok("TODO: 공지사항 생성");
    }

    @PutMapping("/{noticeId}")
    @Operation(summary = "공지사항 수정 (ADMIN)", description = "관리자 권한으로 공지사항을 수정합니다.")
    public ResponseEntity<?> updateNotice(@PathVariable Long noticeId, @RequestBody Object request) {
        return ResponseEntity.ok("TODO: 공지사항 수정");
    }

    @DeleteMapping("/{noticeId}")
    @Operation(summary = "공지사항 삭제 (ADMIN)", description = "관리자 권한으로 공지사항을 삭제합니다.")
    public ResponseEntity<?> deleteNotice(@PathVariable Long noticeId) {
        return ResponseEntity.ok("TODO: 공지사항 삭제");
    }
}
