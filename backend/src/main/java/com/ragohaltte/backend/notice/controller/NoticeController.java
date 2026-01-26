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
            @RequestParam(required = false, defaultValue = "10") Integer limit
    ) {
        return ResponseEntity.ok(noticeList);
    }
    
    // In-memory Mock DB
    private static java.util.List<java.util.Map<String, Object>> noticeList = new java.util.ArrayList<>();
    static {
        // Start empty as requested
    }

    @GetMapping("/{noticeId}")
    @Operation(summary = "공지사항 상세 조회", description = "특정 공지사항의 상세 정보를 조회합니다.")
    public ResponseEntity<?> getNoticeDetail(@PathVariable Long noticeId) {
        return ResponseEntity.ok(java.util.Map.of(
            "id", noticeId, 
            "title", "상세 조회 테스트", 
            "content", "내용", 
            "createdAt", "2024-01-26", 
            "isActive", true
        ));
    }

    @PostMapping
    @Operation(summary = "공지사항 생성 (ADMIN)", description = "관리자 권한으로 공지사항을 생성합니다.")
    public ResponseEntity<?> createNotice(@RequestBody java.util.Map<String, Object> request) {
        request.put("id", System.currentTimeMillis());
        request.put("createdAt", java.time.LocalDate.now().toString());
        request.put("isActive", true);
        noticeList.add(0, request); // Add to front
        return ResponseEntity.ok(request);
    }

    @PutMapping("/{noticeId}")
    @Operation(summary = "공지사항 수정 (ADMIN)", description = "관리자 권한으로 공지사항을 수정합니다.")
    public ResponseEntity<?> updateNotice(@PathVariable Long noticeId, @RequestBody java.util.Map<String, Object> request) {
        for (java.util.Map<String, Object> n : noticeList) {
            if (n.get("id").toString().equals(noticeId.toString())) {
                n.putAll(request);
                return ResponseEntity.ok(n);
            }
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{noticeId}")
    @Operation(summary = "공지사항 삭제 (ADMIN)", description = "관리자 권한으로 공지사항을 삭제합니다.")
    public ResponseEntity<?> deleteNotice(@PathVariable Long noticeId) {
        noticeList.removeIf(n -> n.get("id").toString().equals(noticeId.toString()));
        return ResponseEntity.ok().build();
    }
}
