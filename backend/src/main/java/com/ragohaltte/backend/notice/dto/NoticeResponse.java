package com.ragohaltte.backend.notice.dto;

import com.ragohaltte.backend.notice.entity.Notice;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class NoticeResponse {
    private Long id;
    private String title;
    private String content;
    private String createdAt;
    private Boolean isActive;
    private Long authorId;
    private String authorName;

    public static NoticeResponse from(Notice notice) {
        return NoticeResponse.builder()
                .id(notice.getId())
                .title(notice.getTitle())
                .content(notice.getContent())
                .createdAt(notice.getCreatedAt().toString())
                .isActive(notice.getIsActive())
                .authorId(notice.getAuthor() != null ? notice.getAuthor().getId() : null)
                .authorName(notice.getAuthor() != null ? notice.getAuthor().getNickname() : "관리자")
                .build();
    }
}
