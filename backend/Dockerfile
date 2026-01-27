# --- Stage 1: Build (Gradle 빌드 주방) ---
FROM gradle:8.5-jdk17 AS builder
WORKDIR /app

# [레이어 캐싱] 의존성 파일을 먼저 복사하여 라이브러리 다운로드 시간 단축
COPY build.gradle settings.gradle ./
RUN gradle build -x test --parallel --continue > /dev/null 2>&1 || true

# 전체 소스 코드 복사 후 실제 빌드 진행
COPY . .
RUN gradle clean bootJar -x test

# --- Stage 2: Run (실행 전용 홀) ---
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# 빌드 스테이지에서 생성된 jar 파일만 가져오기
COPY --from=builder /app/build/libs/*.jar app.jar

# 컨테이너 실행 시 외부 설정 파일을 명시적으로 포함
ENTRYPOINT ["java", "-Dspring.config.location=optional:classpath:/application.yaml,optional:file:/app/application-secret.yml", "-jar", "app.jar"]

EXPOSE 8080