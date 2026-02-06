package com.ragohaltte.backend.clicker.controller;

import com.ragohaltte.backend.clicker.dto.ClickerDto;
import com.ragohaltte.backend.clicker.service.ClickerService;
import com.ragohaltte.backend.common.security.CustomUserDetails;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/clicker")
@RequiredArgsConstructor
@Tag(name = "Clicker Game API", description = "이스터에그 미니게임 API")
public class ClickerController {

    private final ClickerService clickerService;

    @PostMapping("/sync")
    @Operation(summary = "클릭 데이터 동기화", description = "클라이언트에서 모은 클릭 데이터를 서버로 전송합니다.")
    public ResponseEntity<ClickerDto.SyncResponse> sync(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestBody ClickerDto.SyncRequest request) {
        
        // 이메일 인증 체크
        if (!Boolean.TRUE.equals(userDetails.getUser().getEmailVerified())) {
            throw new IllegalStateException("이메일 인증된 유저만 참여 가능합니다.");
        }

        ClickerDto.SyncResponse response = clickerService.sync(
                userDetails.getUser().getId(),
                request.getClickCount()
        );
        return ResponseEntity.ok(response);
    }
}
