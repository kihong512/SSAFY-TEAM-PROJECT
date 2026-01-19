# Git Branch & Commit Convention

우리 프로젝트는 **Git Flow** 전략을 기반으로 하며, 유지보수성과 가독성을 위해 아래 규칙을 엄격히 따릅니다.

---

## 1. 브랜치 전략 (Branch Strategy)

우리는 **`master`**, **`develop`**, **`feature`** 3가지 단계로 브랜치를 관리합니다.

### 📜 주요 브랜치 (Main Branches)

| 브랜치명 | 설명 | 규칙 |
| --- | --- | --- |
| **master** | 배포 가능한 최신 상태 (Production) | ⛔ 직접 푸시 금지 / `develop`에서만 병합 가능 |
| **develop** | 다음 배포를 위한 개발 내역 통합 (Integration) | ⛔ 직접 푸시 금지 / `feature` 브랜치에서 MR로 병합 |

### 🌿 작업 브랜치 (Topic Branches)

| 브랜치명 | 설명 | 생성 기준 (Base) | 병합 대상 (Target) |
| --- | --- | --- | --- |
| **feat/...** | 새로운 기능 개발 | `develop` | `develop` |
| **fix/...** | 버그 수정 | `develop` | `develop` |
| **hotfix/...** | 배포 중인 버전의 긴급 수정 | `master` | `master` & `develop` |
| **chore/...** | 설정 및 기타 작업 | `develop` | `develop` |

---

## 2. 브랜치 네이밍 규칙 (Naming Convention)

브랜치 이름만 보고도 **작업의 성격**과 **영역**을 파악할 수 있도록 계층 구조를 사용합니다.

### 📐 기본 포맷

- **슬래시(`/`)**를 사용하여 폴더 구조처럼 관리합니다.

```
type/scope/issue-description
```

### ✅ 작성 예시 (Best Practices)

**1. 백엔드 로그인 기능 개발** 

```
feat/backend/login
```

**2. 프론트엔드 메인 페이지 UI 수정**

```
feat/frontend/main-page-ui
```

**3. 전체 프로젝트 설정 변경**

```
chore/root/setup-directory
```

**4. 긴급 버그 수정**

```
hotfix/backend/payment-error
```

---

# 📜 Git Commit Convention Rule

## 1. 기본 포맷 (Format)

모든 커밋 메시지는 다음 형식을 따릅니다.

```
type(scope): subject

body (Optional: 내용이 길 경우 한 줄 띄우고 상세 작성)
footer (Optional: 이슈 번호 해결 시, 예: #123)
```

## 2. Scope (영역)

모노레포 구조이므로 **어디를 수정했는지** 명시하는 것이 가장 중요합니다.

| **Scope** | **설명** |
| --- | --- |
| **backend** | Spring Boot, Java, DB, API 관련 변경 사항 |
| **frontend** | React/Vue, UI, 클라이언트 로직 변경 사항 |
| **infra** | Docker, CI/CD, AWS, Nginx 설정 등 |
| **root** | 프로젝트 최상위 설정 (.gitignore, README 등) |

> 예시: feat(backend): ..., fix(frontend): ...
> 

## 3. Type (태그)

개발의 성격을 명확히 구분합니다.

| **Type** | **설명** |
| --- | --- |
| **feat** | 새로운 기능 추가 (Features) |
| **fix** | 버그 수정 (Bug Fixes) |
| **refactor** | 기능 변경 없는 코드 구조 개선 (Refactoring) |
| **style** | 코드 포맷팅, 세미콜론 누락 등 (로직 영향 X) |
| **docs** | 문서 수정 (README, Swagger, Javadoc 등) |
| **test** | 테스트 코드 추가/수정 (Production Code 변경 X) |
| **chore** | 빌드 설정, 패키지 매니저, 라이브러리 업데이트 등 |
| **perf** | 성능 개선 (Performance) |

## 4. Subject (제목) 규칙

- **명령문(Imperative mood)**으로 작성합니다.
    - Good: "로그인 API 구현" (Add login API)
    - Bad: "로그인 API 구현했음" (Added login API)
- 문장 끝에 **마침표(.)를 찍지 않습니다.**
- 영문/한글 혼용 가능하나, **팀 내에서는 통일**하는 것이 좋습니다. (보통 한국어 프로젝트면 "한글 제목"이 직관적입니다.)

---

## 5. 실전 예시 (Example)

### ✅ Backend 기능 추가

```
feat(backend): 회원가입 이메일 중복 검사 로직 추가
```

### ✅ Frontend 버그 수정

```
fix(frontend): 로그인 버튼 클릭 시 발생하는 404 에러 수정
```

### ✅ 공통 설정 변경

```
chore(root): .gitignore에 로컬 환경 설정 파일 추가
```

### ✅ 상세 내용이 필요한 경우 (Body 포함)

```
refactor(backend): 주식 매수 로직 트랜잭션 처리 개선

- 기존 단일 트랜잭션을 분리하여 데드락 방지
- 낙관적 락(Optimistic Lock) 적용
```

---

깃 컨벤션 참고 : https://nohack.tistory.com/17
