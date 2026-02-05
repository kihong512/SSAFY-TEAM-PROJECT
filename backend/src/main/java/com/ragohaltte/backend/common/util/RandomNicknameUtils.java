package com.ragohaltte.backend.common.util;

import java.util.Arrays;
import java.util.List;
import java.security.SecureRandom;

public class RandomNicknameUtils {

    private static final SecureRandom random = new SecureRandom();

    private static final List<String> ADJECTIVES = Arrays.asList(
            "배고픈", "성공한", "떡상하는", "존버하는", "야수의",
            "행복한", "똑똑한", "부유한", "가난한", "떠나는",
            "신나는", "우울한", "즐거운", "용감한", "소심한",
            "빠른", "느린", "조용한", "시끄러운", "차분한",
            "화난", "기쁜", "슬픈", "무서운", "강력한",
            "약한", "건강한", "아픈", "피곤한", "활기찬",
            "지혜로운", "멍청한", "성실한", "게으른", "친절한",
            "불친절한", "겸손한", "오만한", "정직한", "거짓말쟁이",
            "순수한", "타락한", "깨끗한", "더러운", "아름다운",
            "못생긴", "귀여운", "멋진", "섹시한", "못난",
            "오르는", "떨어지는", "매수하는", "매도하는", "기도하는"
    );

    private static final List<String> NOUNS = Arrays.asList(
            "개미", "투자자", "화성행", "주주", "워렌버핏",
            "사자", "호랑이", "곰", "황소", "독수리",
            "상어", "고래", "돌고래", "펭귄", "비둘기",
            "코린이", "주린이", "졸부", "거지", "부자",
            "대장", "쫄병", "왕", "노예", "신",
            "악마", "천사", "영웅", "빌런", "마법사",
            "전사", "궁수", "도적", "성직자", "상인",
            "농부", "어부", "광부", "대장장이", "요리사",
            "의사", "변호사", "판사", "검사", "경찰",
            "소방관", "군인", "탐정", "해적", "우주인",
            "단타꾼", "장투족", "스캘퍼", "세력", "흑우"
    );

    public static String generate() {
        String adjective = ADJECTIVES.get(random.nextInt(ADJECTIVES.size()));
        String noun = NOUNS.get(random.nextInt(NOUNS.size()));
        int number = random.nextInt(10000); // 0 ~ 9999

        // Format: "Adjective Noun #1234"
        return String.format("%s %s #%04d", adjective, noun, number);
    }
}
