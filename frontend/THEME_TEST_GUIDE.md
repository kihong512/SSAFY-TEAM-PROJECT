# 테마 시스템 테스트 가이드

## ✅ 변환 완료된 컴포넌트

- **Marquee** (하단 공지 바) - CSS 변수 사용 ✓
- **GameProgressBoard** (데일리 사이클 바) - CSS 변수 사용 ✓

## 🧪 테스트 방법

### 1. 브라우저에서 앱 열기
현재 `npm run dev`가 실행 중이어야 합니다.

### 2. 개발자도구 Console 열기 (F12)

### 3. 아래 명령어를 하나씩 실행하면서 변화 확인

```javascript
// 쿨 블루 테마로 전환 - 하단 바와 진행도 바가 파란색으로 변경됨
document.documentElement.dataset.theme = 'cool-blue';

// 밝은 핑크 테마로 전환 - 원래의 밝은 핑크/퍼플로 변경
document.documentElement.dataset.theme = 'vibrant-pink';

// 민트 그린 테마로 전환 - 시원한 초록색으로 변경
document.documentElement.dataset.theme = 'mint-green';

// 다시 파스텔로 돌아오기
document.documentElement.dataset.theme = 'warm-pastel';
```

## 👀 확인할 부분

**Marquee (하단 공지 바)**
- NOTICE 배지 색상 변경 ✓
- 공지 텍스트 색상 변경 ✓
- 테두리 색상 변경 ✓
- 배경 그라데이션 변경 ✓

**GameProgressBoard (진행도 바)**
- 진행도 바 그라데이션 색상 변경 ✓
- 테두리 색상 변경 ✓
- 텍스트 색상 변경 ✓

## 📊 각 테마별 색상 미리보기

### Warm Pastel (현재)
- 주요: 더스티 로즈/소프트 피치
- 보조: 라벤더
- 텍스트: 소프트 퍼플 그레이

### Cool Blue
- 주요: 오션 블루/스카이 블루
- 보조: 틸
- 텍스트: 다크 슬레이트

### Vibrant Pink
- 주요: 밝은 마젠타/핫핑크
- 보조: 퍼플
- 텍스트: 다크 퍼플

### Mint Green
- 주요: 민트 그린/틸
- 보조: 세이지
- 텍스트: 다크 그린

## 💡 다음 단계

샘플 컴포넌트가 잘 작동하면:
- 나머지 모든 컴포넌트를 CSS 변수로 변환
- 또는 추가로 변환할 컴포넌트 선택

테스트 후 피드백 주세요!
