package com.ragohaltte.backend.lottery.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.ToString;

import java.util.List;

@Getter
@NoArgsConstructor
@AllArgsConstructor
@ToString
@Schema(description = "5/30 즉석 복권 구매 요청")
public class LotteryBuyRequest {

    @NotNull(message = "로또 번호를 입력해주세요.")
    @Size(min = 5, max = 5, message = "로또 번호는 정확히 5개여야 합니다.")
    @Schema(description = "선택할 번호 5개 (1~30)", example = "[3, 7, 12, 25, 30]")
    private List<Integer> numbers;
}

