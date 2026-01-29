#!/bin/bash
set -e # [추가] 명령어 하나라도 실패하면 즉시 스크립트 중단 (에러 보고)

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

# 2. 새로운 버전 빌드 및 컨테이너 실행
# -p 옵션으로 프로젝트 이름을 다르게 주어 별개 그룹으로 관리합니다.
BACKEND_PORT=$TARGET_PORT docker compose -p app-$TARGET_PORT up -d --build backend

# 3. 신규 서버가 뜰 때까지 헬스 체크
echo "🔍 신규 서버 기동 대기 중..."
for i in {1..20}; do
  # Actuator를 통해 서버가 'UP' 상태인지 확인
  STATUS=$(curl -s http://localhost:$TARGET_PORT/actuator/health | jq -r .status)
  if [ "$STATUS" == "UP" ]; then
    echo "✅ 서버 기동 완료!"
    break
  fi
  sleep 5
done

# 4. Nginx 설정 스위칭 (8080 <-> 8081 교체)
echo "🔄 Nginx 트래픽 스위칭..."
sed -i "s/172.17.0.1:$BEFORE_PORT/172.17.0.1:$TARGET_PORT/g" ./nginx/default.conf

# 5. Nginx 리로드 (중단 없이 설정만 새로고침)
docker exec nginx nginx -s reload

# 6. 구버전 컨테이너 종료 및 삭제
echo "🧹 구버전($BEFORE_PORT) 컨테이너 정리..."
docker compose -p app-$BEFORE_PORT down

echo "🎉 무중단 배포 완료!"