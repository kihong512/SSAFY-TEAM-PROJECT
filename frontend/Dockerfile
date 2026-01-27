# 빌드를 위해 Node.js 환경이 필요합니다. (LTS 버전인 22-alpine 권장)
FROM node:22-alpine AS build-stage

WORKDIR /app

# [레이어 캐싱] 의존성 파일을 먼저 복사하여, 수정이 없을 시 npm install 시간을 단축합니다.
COPY package*.json ./
RUN npm ci

# 소스 코드를 복사합니다.
COPY . .

# package.json에 명시된 "tsc -b && vite build"를 실행합니다.
# 결과물은 자동으로 /app/dist 폴더에 생성됩니다.
RUN npm run build

# --- Stage 2: Production (서빙 단계) ---
# 실행을 위해 가벼운 Nginx 이미지를 사용합니다.
FROM nginx:stable-alpine

# 빌드 스테이지에서 생성된 'dist' 폴더의 내용만 Nginx의 기본 웹 경로로 복사합니다.
COPY --from=build-stage /app/dist /usr/share/nginx/html

# 프론트엔드 전용 nginx.conf를 컨테이너 설정으로 복사합니다.
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]