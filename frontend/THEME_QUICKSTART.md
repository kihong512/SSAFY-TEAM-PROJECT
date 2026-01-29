# CSS Variable Theme System - Quick Start Guide

## 🚀 바로 테마 전환해보기

1. **브라우저에서 앱 열기** (`npm run dev` 실행 중이어야 함)

2. **개발자도구 Console 열기** (F12)

3. **아래 명령어 중 하나 실행:**
```javascript
// 쿨 블루 테마
document.documentElement.dataset.theme = 'cool-blue';

// 밝은 핑크 테마 (원래 색상)
document.documentElement.dataset.theme = 'vibrant-pink';

// 민트 그린 테마
document.documentElement.dataset.theme = 'mint-green';

// 파스텔 테마 (현재 디폴트)
document.documentElement.dataset.theme = 'warm-pastel';
```

## 📝 다음 할 일

현재 테마 시스템 기본 구조가 완성되었습니다. 다음 단계는:

1. **컴포넌트 마이그레이션 선택:**
   - Option A: 자동으로 모든 컴포넌트를 CSS 변수로 변환 (추천)
   - Option B: 샘플 컴포넌트 1-2개만 먼저 변환해서 테스트

어떤 옵션을 원하시나요?

## 💡 컴포넌트에서 사용법

기존 코드:
```tsx
className="bg-[#E5989B] text-[#5D4E6D] border-[#FFB4A2]"
```

새로운 코드:
```tsx
className="bg-[var(--color-primary)] text-[var(--color-text-primary)] border-[var(--color-primary-light)]"
```

## 📂 생성된 파일들

- ✅ `src/styles/themes/warm-pastel.css` - 현재 파스텔 테마
- ✅ `src/styles/themes/cool-blue.css` - 블루 테마
- ✅ `src/styles/themes/vibrant-pink.css` - 원래 밝은 테마  
- ✅ `src/styles/themes/mint-green.css` - 그린 테마
- ✅ `src/styles/themes/README.md` - 전체 가이드
- ✅ `src/styles/theme.css` - 업데이트됨
