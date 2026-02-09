# 📑 프로젝트 포팅 매뉴얼 (통합 배포 가이드)

## 1. 배포 환경 (Environment)

프로젝트가 정상적으로 구동되기 위해 서버(EC2)에 사전 설치되어야 할 환경 정보입니다.

컴퓨팅: AWS EC2 (Ubuntu 20.04/22.04 LTS)
Java: OpenJDK 17 (빌드 환경)
엔진: Docker & Docker Compose (컨테이너 오케스트레이션)
웹 서버: Nginx (Reverse Proxy 역할, HTTPS 설정 등 담당)

데이터베이스 (Storage)
RDBMS: MySQL 8.0 (사용자 정보, 주식 데이터, 거래 내역 저장)
Cache: Redis (동기화 데이터 또는 세션 관리용)

CI/CD 도구
GitLab CI
GitLab Runner
Docker Hub / GitLab Registry

---

## 2. 데이터베이스 설정 (SQL)

`exec` 폴더에 포함된 덤프 파일과 초기 데이터를 이용하여 데이터베이스 스키마 및 기초 데이터를 구축합니다.

# 1. 데이터베이스 접속 및 생성

mysql -u [계정] -p -e "CREATE DATABASE [데이터베이스명];"

# 2. 스키마(Schema) 적용

스키마는 Dump20260209_StructureOnly 파일의 압축을 풀어

mysql -u [계정] -p [데이터베이스명] < ./exec/db/Dump20260209_StructureOnly 내부 sql 파일

# 3. 초기 데이터(Data) 주입

mysql -u [계정] -p [데이터베이스명] < ./exec/db/Dump20260209_assets.sql
mysql -u [계정] -p [데이터베이스명] < ./exec/db/Dump20260209_news.sql
mysql -u [계정] -p [데이터베이스명] < ./exec/db/Dump20260209_priceHistory.sql

---

## 3. GitLab CI/CD 환경 변수 설정

배포 스크립트(`deploy.sh`) 및 애플리케이션 설정에서 참조하는 변수들을 GitLab에 등록해야 합니다.

- **설정 경로:** `GitLab Project > Settings > CI/CD > Variables`
- **등록 리스트:**
  | 변수 이름 | 값 |
  | --- | --- |
  | EC2_HOST | 호스트 주소 |
  | EC2_PEM_KEY | PEM 키 |

---

## 4. GitLab Runner 설정

프로젝트 빌드 및 배포를 담당할 Runner를 서버에 설치하고 등록합니다.

### 4.1. Runner 설치

```bash
# 저장소 추가 및 설치
curl -L "https://packages.gitlab.com/install/repositories/runner/gitlab-runner/script.deb.sh" | sudo bash
sudo apt-get install gitlab-runner

```

### 4.2. Runner 등록

```bash
sudo gitlab-runner register

```

- **URL:** `https://lab.ssafy.com/s14-webmobile1-sub1/S14P11B203.git`
- **Token:** 프로젝트 `Settings > CI/CD > Runners`에서 확인한 토큰 입력
- **Tags:** `deploy` (또는 `.gitlab-ci.yml`에 설정한 태그)
- **Executor:** `shell`

### 4.3. Docker 권한 부여

Runner가 `deploy.sh` 실행 중 도커 명령어를 사용할 수 있도록 권한을 추가합니다. **(필수)**

```bash
sudo usermod -aG docker gitlab-runner
sudo systemctl restart gitlab-runner

```

---

## 5. 배포 프로세스 (Build & Deploy)

본 프로젝트는 GitLab CI/CD 파이프라인을 통해 자동 배포됩니다.

1. **빌드 및 패키징:** `.gitlab-ci.yml` 정의에 따라 소스 코드를 빌드하고 Docker 이미지를 생성하여 Registry에 푸시합니다.
2. **배포 실행:** 등록된 Runner가 배포 서버에 접속하여 `exec/deploy.sh`를 실행합니다.
3. **`deploy.sh` 역할:**

- 기존 컨테이너 중지 및 삭제
- 최신 Docker 이미지 Pull
- `docker-compose up -d`를 통한 컨테이너 재실행
