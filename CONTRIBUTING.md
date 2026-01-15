

```markdown
# Git Commit Convention

우리 프로젝트의 유지보수성과 가독성을 위해 아래의 커밋 컨벤션을 따릅니다.

## 1. 커밋 메시지 구조 (Structure)

기본적으로 **Angular Commit Convention**을 따르며, 구조는 아래와 같습니다.

```text
type(scope): subject

body (Optional)
footer (Optional)

```

* **type**: 커밋의 성격 (필수)
* **scope**: 변경된 영역 (선택, 권장)
* **subject**: 커밋 제목 (필수)
* **body**: 상세 내용 (선택)
* **footer**: 이슈 트래킹 번호 등 (선택)

---

## 2. Type (태그)

커밋의 성격을 명확히 하기 위해 아래의 타입을 사용합니다.

| Type | 설명 |
| --- | --- |
| **feat** | 새로운 기능 추가 (Features) |
| **fix** | 버그 수정 (Bug Fixes) |
| **refactor** | 기능 변경 없는 코드 구조 개선 (Refactoring) |
| **style** | 코드 포맷팅, 세미콜론 누락, 오타 수정 등 (로직 영향 없음) |
| **docs** | 문서 수정 (README, Swagger, Javadoc 등) |
| **test** | 테스트 코드 추가 및 수정 |
| **chore** | 빌드 설정, 패키지 매니저, 라이브러리 업데이트 등 |
| **perf** | 성능 개선 (Performance) |
| **infra** | 배포, Docker, CI/CD, 인프라 설정 등 |
| **init** | 프로젝트 초기 생성 |

---

## 3. Scope (영역)

모노레포 구조이므로 변경된 모듈을 명시합니다.

* `backend`: Spring Boot, Java, DB 관련
* `frontend`: React, UI, 클라이언트 로직
* `common`: 양쪽 모두에 영향을 주는 공통 설정
* `infra`: Docker, Jenkins, AWS 등 인프라 설정
* `root`: 최상위 설정 파일 (.gitignore, README 등)

---

## 4. Subject (제목) 규칙

1. **명령문(Imperative mood)**으로 작성합니다.
* Good: "로그인 API 구현"
* Bad: "로그인 API 구현했음"


2. 문장 끝에 **마침표(.)를 찍지 않습니다.**
3. 영문/한글 혼용 가능하나, 팀 내 소통을 위해 **한글**을 권장합니다.

---

## 5. 작성 예시 (Examples)

**기능 추가**

```text
feat(backend): 회원가입 이메일 중복 검사 로직 추가

```

**버그 수정**

```text
fix(frontend): 로그인 버튼 클릭 시 404 에러 수정

```

**리팩토링 (상세 내용 포함)**

```text
refactor(backend): 주식 매수 트랜잭션 격리 수준 변경

- 기존 READ_COMMITTED에서 REPEATABLE_READ로 변경
- 동시성 이슈 방지를 위한 락 적용

```

**설정 변경**

```text
chore(root): .gitignore에 시크릿 설정 파일 추가

