#!/bin/bash
set -e

# 1. 현재 어떤 포트가 사용 중인지 default.conf 파일에서 확인
EXIST_8080=$(grep "8080" ./nginx/default.conf || true)

if [ -n "$EXIST_8080" ]; then
    TARGET_PORT=8081
    BEFORE_PORT=8080
else
    TARGET_PORT=8080
    BEFORE_PORT=8081
fi

echo "🚀 배포 타겟 포트: $TARGET_PORT (기존: $BEFORE_PORT)"

# 1.5 기초 인프라 생존 확인 (유연한 이름 체크)
echo "🔍 기초 인프라(Nginx, DB, Redis), 모니터링 컨테이너(Prometheus, Grafana) 상태 확인..."

# container_name을 제거했으므로 관대한 이름 매칭을 사용합니다.
check_and_up() {
    local service_name=$1
    if ! docker ps --format '{{.Names}}' | grep -q "$service_name"; then
        echo "⚠️ $service_name 서비스가 없습니다. 기동합니다..."
        docker compose up -d $service_name
    fi
}

check_and_up "db"
check_and_up "redis"
check_and_up "grafana"
check_and_up "prometheus"
check_and_up "frontend"

# 2. 새로운 버전 빌드 및 컨테이너 실행
echo "🏗️ 신규 버전($TARGET_PORT) 백엔드 기동 시작..."
# [중요] export를 통해 변수를 확실히 전달하고, --no-deps로 DB 재실행을 막습니다.
export BACKEND_PORT=$TARGET_PORT
docker compose -p app-$TARGET_PORT up -d --build --no-deps backend

# 3. 신규 서버가 뜰 때까지 헬스 체크
echo "🔍 신규 서버 기동 대기 중..."
for i in {1..20}; do
  # curl 실패 시 에러 무시를 위해 || true 추가
  STATUS=$(curl -s http://localhost:$TARGET_PORT/actuator/health | jq -r .status || echo "DOWN")
  if [ "$STATUS" == "UP" ]; then
    echo "✅ 서버 기동 완료!"
    break
  fi

  if [ $i -eq 20 ]; then
    echo "❌ 서버 기동 실패 (타임아웃)"
    # 실패 시 새로 띄운 프로젝트 정리
    docker compose -p app-$TARGET_PORT down
    exit 1
  fi
  echo "심장 박동 확인 중... ($i/20)"
  sleep 5
done

check_and_up "nginx"

# 4. Nginx 설정 스위칭
echo "🔄 Nginx 트래픽 스위칭..."
sed -i "s/172.17.0.1:$BEFORE_PORT/172.17.0.1:$TARGET_PORT/g" ./nginx/default.conf

# 5. Nginx 리로드 (이름이 바뀔 수 있으므로 docker ps로 찾아서 실행)
NGINX_NAME=$(docker ps --format '{{.Names}}' | grep "nginx" | head -n 1)
docker exec $NGINX_NAME nginx -s reload

# 6. 구버전 컨테이너 종료 및 삭제
echo "🧹 구버전($BEFORE_PORT) 컨테이너 정리..."
# 구버전 프로젝트 폴더가 아닌 현재 환경에서 down을 날려야 하므로 -p 옵션 유지
docker compose -p app-$BEFORE_PORT down

echo "🎉 무중단 배포 완료!"