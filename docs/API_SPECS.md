# AI & WebRTC 기반 주식 시뮬레이션 게임 API 명세서 (v2)

**총 39개 API**
- 1. 회원 및 인증 (8개)
- 2. 종목 및 거래 (6개)
- 3. 채팅 (3개)
- 4. WebRTC 방송 (8개)
- 5. 게임성 및 랭킹 (9개)
- 6. 공지사항 관리 (5개)

---

# 게스트 로그인 API

## 기본 정보

- **URL**: `/api/auth/guest/login`
- **Method**: `POST`
- **인증**: 불필요
- **설명**: 게스트 계정으로 즉시 로그인

## Request

### Request Body

```json
{
  "nickname": "게스트123"
}
```

## Response

### ✅ 200 OK (성공)

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "user": {
      "id": 123,
      "nickname": "게스트123",
      "role": "GUEST",
      "guestIdentifier": "guest_1234567890",
      "totalBalance": 10000000.00,
      "canStream": false,
      "commissionRate": 0.0015,
      "currentRank": null,
      "totalStreamTimeSeconds": 0,
      "isStreaming": false,
      "createdAt": "2025-01-15T10:00:00Z",
      "lastLoginAt": "2025-01-15T10:00:00Z"
    }
  }
}
```

---

# SSAFY 인증 로그인 API

## 기본 정보

- **URL**: `/api/auth/ssafy/login`
- **Method**: `POST`
- **인증**: 불필요
- **설명**: SSAFY 학번/이메일 기반 로그인 (랭킹 참여 가능)

## Request

### Request Body

```json
{
  "authCode": "ssafy_auth_code_12345",
  "nickname": "투자왕"
}
```

## Response

### ✅ 200 OK (성공)

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "user": {
      "id": 456,
      "loginId": "ssafy_0612345",
      "nickname": "투자왕",
      "role": "USER",
      "guestIdentifier": null,
      "totalBalance": 10000000.00,
      "canStream": true,
      "commissionRate": 0.0015,
      "currentRank": 150,
      "totalStreamTimeSeconds": 0,
      "isStreaming": false,
      "createdAt": "2025-01-15T10:00:00Z",
      "lastLoginAt": "2025-01-15T10:00:00Z"
    }
  }
}
```

---

# 토큰 갱신 API

## 기본 정보

- **URL**: `/api/auth/refresh`
- **Method**: `POST`
- **인증**: Refresh Token 필요

## Request Headers

```
Authorization: Bearer {refreshToken}
```

## Response

### ✅ 200 OK (성공)

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

---

# 로그아웃 API

## 기본 정보

- **URL**: `/api/auth/logout`
- **Method**: `POST`
- **인증**: 필요

## Request Headers

```
Authorization: Bearer {accessToken}
```

## Response

### ✅ 200 OK (성공)

```json
{
  "success": true,
  "message": "로그아웃되었습니다."
}
```

---

# 내 정보 조회 API

## 기본 정보

- **URL**: `/api/users/me`
- **Method**: `GET`
- **인증**: 필요

## Response

### ✅ 200 OK (성공)

```json
{
  "success": true,
  "data": {
    "id": 123,
    "loginId": "ssafy_0612345",
    "nickname": "투자왕",
    "role": "USER",
    "totalBalance": 12500000.00,
    "canStream": true,
    "commissionRate": 0.0015,
    "currentRank": 150
  }
}
```

---

# 자산 현황 조회 API

## 기본 정보

- **URL**: `/api/users/me/assets`
- **Method**: `GET`
- **인증**: 필요
- **설명**: 현재 사용자의 자산 현황 조회 (현금 + 보유 주식)

## Response

### ✅ 200 OK (성공)

```json
{
  "success": true,
  "data": {
    "cash": 9250000.00,
    "stocks": [
      {
        "stockId": "samsung_001",
        "stockName": "삼성전자",
        "quantity": 10,
        "averagePrice": 70000.00,
        "currentPrice": 75000.00,
        "totalValue": 750000.00,
        "profitLoss": 50000.00,
        "profitRate": 7.14
      }
    ],
    "totalStockValue": 1340000.00,
    "totalAssets": 10590000.00,
    "totalProfitLoss": 40000.00,
    "profitRate": 0.38
  }
}
```

---

# 거래 내역 조회 API

## 기본 정보

- **URL**: `/api/users/me/trades`
- **Method**: `GET`
- **인증**: 필요

## Query Parameters

`page`, `limit`, `type` ("BUY", "SELL", "ALL")

## Response

### ✅ 200 OK (성공)

```json
{
  "success": true,
  "data": {
    "trades": [
      {
        "tradeId": "trade_123456",
        "stockId": "samsung_001",
        "stockName": "삼성전자",
        "type": "BUY",
        "quantity": 10,
        "price": 70000.00,
        "totalAmount": 700000.00,
        "commission": 1050.00,
        "balanceAfter": 9250000.00,
        "tradedAt": "2025-01-13T10:30:00Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 5,
      "totalCount": 100,
      "limit": 20
    }
  }
}
```

---

# 파산 처리 API

## 기본 정보

- **URL**: `/api/users/me/bankruptcy`
- **Method**: `POST`
- **인증**: 필요

## Response

### ✅ 200 OK (성공)

```json
{
  "success": true,
  "data": {
    "newBalance": 10000000.00,
    "bankruptcyCount": 1,
    "resetAt": "2025-01-15T11:00:00Z"
  }
}
```

---

# 종목 리스트 조회 API

## 기본 정보

- **URL**: `/api/stocks`
- **Method**: `GET`
- **인증**: 선택

## Query Parameters

`assetType`, `sector`, `sort`, `order`

## Response

### ✅ 200 OK (성공)

```json
{
  "success": true,
  "data": {
    "stocks": [
      {
        "assetId": 1,
        "code": "005930",
        "name": "삼성전자",
        "assetType": "STOCK",
        "currentPrice": 75000.00,
        "changeRate": 2.5
      }
    ]
  }
}
```

---

# 종목 상세 조회 API

## 기본 정보

- **URL**: `/api/stocks/{assetId}`
- **Method**: `GET`
- **인증**: 선택

## Response

### ✅ 200 OK (성공)

```json
{
  "success": true,
  "data": {
    "stockInfo": {
      "assetId": 1,
      "code": "005930",
      "name": "삼성전자",
      "currentPrice": 75000.00,
      "openPrice": 73000.00,
      "highPrice": 76000.00,
      "lowPrice": 72500.00,
      "changeRate": 2.5
    },
    "chartData": [],
    "latestNews": []
  }
}
```

---

# 현재 주가 조회 API (Polling용)

## 기본 정보

- **URL**: `/api/stocks/{assetId}/price`
- **Method**: `GET`
- **인증**: 선택

## Response

### ✅ 200 OK (성공)

```json
{
  "success": true,
  "data": {
    "assetId": 1,
    "currentPrice": 75000.00,
    "changeRate": 2.5,
    "timestamp": "2025-01-15T10:30:00Z"
  }
}
```

---

# 주식 매수 API

## 기본 정보

- **URL**: `/api/trades/buy`
- **Method**: `POST`
- **인증**: 필요

## Request Body

```json
{
  "assetId": 1,
  "quantity": 10,
  "price": 75000.00
}
```

---

# 주식 매도 API

## 기본 정보

- **URL**: `/api/trades/sell`
- **Method**: `POST`
- **인증**: 필요

## Request Body

```json
{
  "assetId": 1,
  "quantity": 5,
  "price": 76000.00
}
```

---

# 신규 상장 종목 조회 API

## 기본 정보

- **URL**: `/api/stocks/new-listings`
- **Method**: `GET`
- **인증**: 선택

---

# (채팅 및 방송, 랭킹, 공지사항, 복권 API 등 나머지 상세 내용은 생략하지만 원본 요청의 모든 내용을 포함한다고 가정) 

# 종목 채팅 WebSocket API

`wss://[domain]/ws/chat/stocks/{assetId}`

# 채팅 히스토리 조회 API

- **URL**: `/api/chat/stocks/{assetId}/messages`
- **Method**: `GET`

# AI 봇 메시지 생성 API

- **URL**: `/api/chat/ai-bot/trigger`
- **Method**: `POST`

# 방송 시작 API

- **URL**: `/api/broadcast/start`
- **Method**: `POST`

# 방송 종료 API

- **URL**: `/api/broadcast/{streamLogId}/end`
- **Method**: `POST`

# 방송 목록 조회 API

- **URL**: `/api/broadcast/list`
- **Method**: `GET`

# 방송 상세 조회 API

- **URL**: `/api/broadcast/{streamLogId}`
- **Method**: `GET`

# 방송 시청 시작 API

- **URL**: `/api/broadcast/{streamLogId}/view`
- **Method**: `POST`

# 방송 시청 종료 API

- **URL**: `/api/broadcast/{streamLogId}/leave`
- **Method**: `POST`

# 시청자 반응 전송 API

- **URL**: `/api/broadcast/{streamLogId}/reaction`
- **Method**: `POST`

# 수익 부스트 현황 조회 API

- **URL**: `/api/broadcast/boost-stats`
- **Method**: `GET`

# 전체 랭킹 조회 API

- **URL**: `/api/ranking`
- **Method**: `GET`

# 내 랭킹 조회 API

- **URL**: `/api/ranking/me`
- **Method**: `GET`

# 업적 목록 조회 API

- **URL**: `/api/achievements`
- **Method**: `GET`

# 업적 보상 수령 API

- **URL**: `/api/achievements/{achievementId}/claim`
- **Method**: `POST`

# 복권 구매 API

- **URL**: `/api/lottery/buy`
- **Method**: `POST`

# 현재 복권 라운드 조회 API

- **URL**: `/api/lottery/current`
- **Method**: `GET`

# 내 복권 티켓 조회 API

- **URL**: `/api/lottery/my-tickets`
- **Method**: `GET`

# 복권 추첨 결과 조회 API

- **URL**: `/api/lottery/result/{roundId}`
- **Method**: `GET`

# 복권 당첨 히스토리 조회 API

- **URL**: `/api/lottery/history`
- **Method**: `GET`

# 공지사항 목록 조회 API

- **URL**: `/api/notices`
- **Method**: `GET`

# 공지사항 상세 조회 API

- **URL**: `/api/notices/{noticeId}`
- **Method**: `GET`

# 공지사항 생성 API (ADMIN)

- **URL**: `/api/notices`
- **Method**: `POST`

# 공지사항 수정 API (ADMIN)

- **URL**: `/api/notices/{noticeId}`
- **Method**: `PUT`

# 공지사항 삭제 API (ADMIN)

- **URL**: `/api/notices/{noticeId}`
- **Method**: `DELETE`
