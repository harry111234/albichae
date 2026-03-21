# API 설계서

| 항목 | 내용 |
|------|------|
| **프로젝트명** | ALBICHAE (AI 사주/궁합/운세 서비스) |
| **문서 버전** | v1.0 |
| **작성일** | 2026-03-14 |
| **작성자** | - |
| **승인자** | - |
| **문서 상태** | 초안 |

---

## 변경 이력

| 버전 | 날짜 | 작성자 | 변경 내용 |
|------|------|--------|-----------|
| v0.1 | 2026-03-14 | - | 초안 작성 (SRS, 비즈니스정책서 기반) |
| v1.0 | 2026-03-14 | - | 최종 승인 |

---

## 목차

1. [API 설계 원칙](#1-api-설계-원칙)
2. [인증/인가](#2-인증인가)
3. [공통 규격](#3-공통-규격)
4. [API 엔드포인트 목록](#4-api-엔드포인트-목록)
5. [API 상세 명세](#5-api-상세-명세)
6. [에러 코드 테이블](#6-에러-코드-테이블)
7. [Rate Limiting 정책](#7-rate-limiting-정책)
8. [API 변경 관리](#8-api-변경-관리)

---

## 1. API 설계 원칙

### 1.1 RESTful 설계 규칙

| 규칙 | 설명 | 예시 |
|------|------|------|
| 자원 중심 URL | URL은 자원(명사)을 표현, 행위(동사)는 HTTP Method로 표현 | `GET /api/members` (O), `GET /api/getMembers` (X) |
| 복수형 사용 | 컬렉션 자원은 복수형 | `/api/members`, `/api/credits` |
| 소문자 + 하이픈 | URL 경로는 소문자, 단어 구분은 하이픈(-) | `/api/new-year-report` (O), `/api/newYearReport` (X) |
| 계층 관계 표현 | 부모-자식 관계는 경로로 표현 | `/api/saju/{memberId}/result` |
| 행위 자원 | 동사가 필요한 경우 명시적으로 사용 | `POST /api/credits/nyang/exchange` |
| 슬래시 규칙 | 후행 슬래시 미사용 | `/api/members` (O), `/api/members/` (X) |

### 1.2 버저닝 전략

| 항목 | 내용 |
|------|------|
| 방식 | 버저닝 없음 (MVP 단일 버전) |
| Base URL | `/api` |
| 프레임워크 | Next.js API Routes (`app/api/...`) |
| 향후 계획 | Breaking Change 발생 시 URL Path 버저닝(`/api/v2`) 도입 검토 |

### 1.3 네이밍 규칙

| 대상 | 규칙 | 예시 |
|------|------|------|
| URL 경로 | kebab-case, 복수형 명사 | `/api/members`, `/api/credits` |
| Query Parameter | camelCase | `?memberId=abc123` |
| Request/Response Body | camelCase | `{ "birthDate": "...", "calendarType": "..." }` |
| Header | 표준 헤더 규칙 | `Authorization`, `Content-Type` |
| 에러 코드 | UPPER_SNAKE_CASE | `INSUFFICIENT_CREDITS`, `MEMBER_NOT_FOUND` |

---

## 2. 인증/인가

### 2.1 인증 방식

| 방식 | 용도 | 헤더 |
|------|------|------|
| NextAuth 세션 토큰 (Cookie) | 모든 API 인증 | `Cookie: next-auth.session-token=...` (또는 `Authorization: Bearer {nextAuthJWT}`) |

ALBICHAE는 **NextAuth**를 인증 기반으로 사용한다. 클라이언트는 NextAuth의 소셜 로그인 Provider(카카오/네이버/구글/이메일)를 통해 인증을 수행하고, NextAuth가 발급한 **세션 토큰**(JWT 또는 세션 쿠키)으로 모든 API 요청을 인증한다. 사용자 정보는 PostgreSQL에 저장된다.

**서버 측 토큰 검증 흐름:**

```
1. 클라이언트가 NextAuth 세션 쿠키와 함께 API 요청
2. Next.js API Route에서 getServerSession(authOptions)으로 세션 검증
3. 검증 성공 시 session.user에서 id, email 등 사용자 정보를 추출하여 요청 처리
4. 검증 실패 시 401 응답 반환
```

### 2.2 NextAuth 세션/JWT 구조

| 항목 | 내용 |
|------|------|
| 발급자 | NextAuth |
| 세션 전략 | JWT (JSON Web Token) |
| 알고리즘 | HS256 (NEXTAUTH_SECRET 기반) |
| 만료 시간 | 30일 (NextAuth 기본값, 설정 가능) |
| 자동 갱신 | NextAuth SessionProvider가 클라이언트에서 자동 갱신 |
| 주요 Claim | `sub` (userId), `email`, `name`, `provider` |

### 2.3 소셜 로그인 플로우

```mermaid
sequenceDiagram
    participant User as 사용자
    participant Web as Web Client (Next.js)
    participant NextAuth as NextAuth API Routes
    participant OAuth as OAuth Provider (카카오/네이버)
    participant DB as PostgreSQL

    Note over User, DB: 카카오 로그인 플로우
    User->>Web: 카카오 로그인 버튼 클릭
    Web->>NextAuth: signIn("kakao") 호출
    NextAuth->>OAuth: 카카오 OAuth 인증 페이지 리다이렉트
    User->>OAuth: 카카오 계정 로그인 및 동의
    OAuth->>NextAuth: Authorization Code 전달 (/api/auth/callback/kakao)
    NextAuth->>OAuth: Code → Access Token 교환
    NextAuth->>DB: 사용자 조회/생성 (PostgreSQL)
    NextAuth->>Web: NextAuth 세션 토큰(JWT) 발급, 쿠키 설정
    Web->>Web: 세션 저장, 페이지 이동
```

### 2.4 인가 (Authorization)

> 역할 정의는 SRS ACT-01, ACT-02와 일치한다.

| 역할 | 접근 가능 자원 | 설명 |
|------|---------------|------|
| `USER` | 자신의 멤버/사주/궁합/운세/크레딧 데이터만 접근 | 일반 회원 (기본 역할) |
| `ADMIN` | 모든 자원 + `/admin` 페이지 접근 | 서비스 운영자 |

**인가 규칙:**

| 규칙 ID | 규칙 | 비고 |
|---------|------|------|
| AUTHZ-001 | 모든 API는 NextAuth 세션 인증이 필수이다 (공개 API 없음) | BP-AUTH-002 |
| AUTHZ-002 | USER는 자신의 `userId`와 연결된 데이터만 조회/수정/삭제 가능하다 | 소유권 검증 |
| AUTHZ-003 | 타 사용자의 멤버/궁합/운세에 접근 시 403 응답을 반환한다 | BP-ERROR-003 |
| AUTHZ-004 | ADMIN 역할은 PostgreSQL `users` 테이블의 `role` 컬럼으로 판별한다 | |
| AUTHZ-005 | Webhook 엔드포인트(`/api/payments/webhook`)는 PG사 서명 검증으로 인증한다 | 별도 인증 |

---

## 3. 공통 규격

### 3.1 요청 포맷

#### 공통 요청 헤더

| 헤더 | 필수 | 설명 | 예시 |
|------|------|------|------|
| `Content-Type` | 필수 (Body 있을 때) | 요청 본문 형식 | `application/json` |
| `Authorization` | 필수 | NextAuth 세션 토큰 (쿠키 자동 전송 또는 Bearer) | `Bearer eyJhbGci...` |
| `Accept` | 선택 | 응답 형식 | `application/json` |

### 3.2 응답 포맷

모든 API 응답은 아래 통일된 형식을 따른다. `data`와 `error`는 상호 배타적이다.

#### 성공 응답

```json
{
  "data": {
    "id": "abc123",
    "name": "홍길동",
    "createdAt": "2026-03-14T09:30:00+09:00"
  },
  "error": null
}
```

#### 목록 응답

```json
{
  "data": [
    { "id": "abc123", "name": "홍길동" },
    { "id": "def456", "name": "김영희" }
  ],
  "error": null
}
```

#### 에러 응답

```json
{
  "data": null,
  "error": {
    "code": "INSUFFICIENT_CREDITS",
    "message": "츄르가 부족합니다. 충전 후 이용해주세요."
  }
}
```

#### 필드 유효성 에러 응답

```json
{
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "입력 정보를 확인해주세요",
    "details": [
      {
        "field": "birthDate",
        "message": "생년월일은 1900-01-01 ~ 2100-09-23 범위여야 합니다"
      }
    ]
  }
}
```

### 3.3 HTTP 상태 코드 사용 규칙

| 상태 코드 | 의미 | 사용 상황 | BP 참조 |
|-----------|------|-----------|---------|
| `200 OK` | 성공 | GET 조회 성공, POST 처리 성공 | |
| `201 Created` | 생성 성공 | 멤버 생성, 궁합 생성 | |
| `204 No Content` | 성공 (응답 본문 없음) | DELETE 삭제 성공 | |
| `400 Bad Request` | 잘못된 요청 | 유효성 검증 실패, 잘못된 파라미터 | BP-ERROR-003 |
| `401 Unauthorized` | 인증 필요 | 토큰 없음, 토큰 만료/무효 | BP-ERROR-003 |
| `403 Forbidden` | 권한 없음 | 타 사용자 데이터 접근, ADMIN 전용 API | BP-ERROR-003 |
| `404 Not Found` | 자원 없음 | 멤버/궁합/운세 결과 미존재 | BP-ERROR-003 |
| `409 Conflict` | 충돌 | 이미 결제된 항목 재결제 시도 | |
| `422 Unprocessable Entity` | 처리 불가 | 비즈니스 규칙 위반 (츄르 부족, 냥 부족 등) | |
| `429 Too Many Requests` | 요청 초과 | Rate Limit 초과 | |
| `500 Internal Server Error` | 서버 오류 | 예상치 못한 서버 오류 | BP-ERROR-003 |
| `502 Bad Gateway` | 게이트웨이 오류 | AI 분석 엔진/PG 연동 장애 | |

### 3.4 시간대 규칙

| 항목 | 내용 | BP 참조 |
|------|------|---------|
| 서비스 기준 시간대 | KST (UTC+9) | BP-RESET-001 |
| 일일운세 리셋 시점 | 매일 00:00 KST | BP-RESET-001 |
| 날짜 포맷 | `YYYY-MM-DD` (dateKey) | BP-RESET-001 |
| 타임스탬프 포맷 | ISO 8601 with KST offset (`2026-03-14T09:30:00+09:00`) | |

---

## 4. API 엔드포인트 목록

### 4.1 인증 API (Auth)

| Method | URL | 설명 | 인증 | 성공 코드 | FR 참조 |
|--------|-----|------|------|-----------|---------|
| GET/POST | `/api/auth/callback/kakao` | 카카오 OAuth callback 처리 (NextAuth) | 불필요 | 200 | FR-001 |
| GET/POST | `/api/auth/callback/naver` | 네이버 OAuth callback 처리 (NextAuth) | 불필요 | 200 | FR-001 |
| GET | `/api/auth/me` | 현재 사용자 정보 조회 | Bearer | 200 | FR-001 |

### 4.2 멤버 API (Members)

| Method | URL | 설명 | 인증 | 성공 코드 | FR 참조 |
|--------|-----|------|------|-----------|---------|
| POST | `/api/members` | 멤버 생성 | Bearer | 201 | FR-002 |
| GET | `/api/members` | 멤버 목록 조회 | Bearer | 200 | FR-002 |
| DELETE | `/api/members/{memberId}` | 멤버 삭제 (cascade) | Bearer | 204 | FR-002 |

### 4.3 사주 API (Saju)

| Method | URL | 설명 | 인증 | 성공 코드 | FR 참조 |
|--------|-----|------|------|-----------|---------|
| GET | `/api/saju/{memberId}/status` | 사주 분석 상태 조회 | Bearer | 200 | FR-003 |
| POST | `/api/saju/{memberId}/pay` | 사주 결과 결제 (1츄르 차감) | Bearer | 200 | FR-003, FR-007 |
| GET | `/api/saju/{memberId}/result` | 사주 결과 조회 (isPaid 확인) | Bearer | 200 | FR-003 |

### 4.4 궁합 API (Gunghap)

| Method | URL | 설명 | 인증 | 성공 코드 | FR 참조 |
|--------|-----|------|------|-----------|---------|
| POST | `/api/gunghap` | 궁합 분석 요청 | Bearer | 201 | FR-004 |
| GET | `/api/gunghap` | 궁합 목록 조회 | Bearer | 200 | FR-004 |
| POST | `/api/gunghap/{gunghapId}/pay` | 궁합 결제 (1츄르 차감) | Bearer | 200 | FR-004, FR-007 |
| GET | `/api/gunghap/{gunghapId}/result` | 궁합 결과 조회 | Bearer | 200 | FR-004 |
| DELETE | `/api/gunghap/{gunghapId}` | 궁합 삭제 | Bearer | 204 | FR-004 |

### 4.5 운세 API (Fortune)

| Method | URL | 설명 | 인증 | 성공 코드 | FR 참조 |
|--------|-----|------|------|-----------|---------|
| POST | `/api/fortune/daily-senggibokduck` | 일일운세 조회 | Bearer | 200 | FR-005 |
| GET | `/api/fortune/{memberId}/new-year-report/{year}/is-paid` | 신년운세 결제 확인 | Bearer | 200 | FR-006 |
| POST | `/api/fortune/{memberId}/new-year-report/{year}` | 신년운세 생성/결제 | Bearer | 200 | FR-006, FR-007 |

### 4.6 크레딧 API (Credits)

| Method | URL | 설명 | 인증 | 성공 코드 | FR 참조 |
|--------|-----|------|------|-----------|---------|
| GET | `/api/credits/balance` | 츄르/냥 잔액 조회 | Bearer | 200 | FR-007 |
| POST | `/api/credits/nyang/exchange` | 냥→츄르 환전 | Bearer | 200 | FR-007 |

### 4.7 결제 API (Payments)

| Method | URL | 설명 | 인증 | 성공 코드 | FR 참조 |
|--------|-----|------|------|-----------|---------|
| GET | `/api/payments/packages` | 츄르 패키지 목록 조회 | Bearer | 200 | FR-008 |
| POST | `/api/payments/checkout` | 결제 요청 생성 | Bearer | 200 | FR-008 |
| POST | `/api/payments/webhook` | PG 결제 완료 webhook | PG 서명 | 200 | FR-008 |

---

## 5. API 상세 명세

### 5.1 GET/POST /api/auth/callback/kakao — 카카오 OAuth callback (NextAuth)

| 항목 | 내용 |
|------|------|
| **URL** | `/api/auth/callback/kakao` |
| **Method** | GET/POST (NextAuth 내부 처리) |
| **인증** | 불필요 (OAuth callback) |
| **설명** | NextAuth가 카카오 OAuth 인증 완료 후 Authorization Code를 받아 세션을 생성한다. NextAuth의 `[...nextauth]` catch-all route가 자동 처리한다. 최초 가입 시 signIn 콜백에서 1츄르를 무료 지급한다. 사용자 정보는 PostgreSQL에 저장된다. |
| **관련 FR** | FR-001 |
| **관련 BP** | BP-AUTH-001 (AUTH-001-2, AUTH-001-6) |

#### 요청/응답

NextAuth가 OAuth 플로우를 자동으로 처리한다. 클라이언트는 `signIn("kakao")`를 호출하면 카카오 인증 페이지로 리다이렉트되고, 인증 완료 후 이 callback URL로 돌아온다.

**NextAuth 콜백 처리:**
- `signIn` 콜백: 최초 가입 시 PostgreSQL에 사용자 생성 + 1츄르 지급
- `session` 콜백: 세션에 userId, provider 정보 포함
- `jwt` 콜백: JWT에 userId, provider 정보 포함

**인증 완료 후 리다이렉트:**
- 최초 가입: `/welcome-page`로 이동
- 기존 회원: `callbackUrl` 또는 홈으로 이동

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 400 | `INVALID_AUTH_CODE` | 인증 코드가 유효하지 않습니다 | 만료되었거나 잘못된 code |
| 500 | `OAUTH_PROVIDER_ERROR` | 카카오 인증 서버 오류가 발생했습니다 | 카카오 API 장애 |

---

### 5.2 GET/POST /api/auth/callback/naver — 네이버 OAuth callback (NextAuth)

| 항목 | 내용 |
|------|------|
| **URL** | `/api/auth/callback/naver` |
| **Method** | GET/POST (NextAuth 내부 처리) |
| **인증** | 불필요 (OAuth callback) |
| **설명** | NextAuth가 네이버 OAuth 인증 완료 후 Authorization Code를 받아 세션을 생성한다. NextAuth의 `[...nextauth]` catch-all route가 자동 처리한다. 사용자 정보는 PostgreSQL에 저장된다. |
| **관련 FR** | FR-001 |
| **관련 BP** | BP-AUTH-001 (AUTH-001-3, AUTH-001-6) |

#### 요청/응답

NextAuth가 OAuth 플로우를 자동으로 처리한다. 클라이언트는 `signIn("naver")`를 호출하면 네이버 인증 페이지로 리다이렉트되고, 인증 완료 후 이 callback URL로 돌아온다.

**NextAuth 콜백 처리:**
- 카카오 로그인과 동일한 signIn/session/jwt 콜백 적용
- 최초 가입 시 PostgreSQL에 사용자 생성 + 1츄르 지급

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 401 | `INVALID_ACCESS_TOKEN` | 네이버 액세스 토큰이 유효하지 않습니다 | 만료/무효 토큰 |
| 500 | `OAUTH_PROVIDER_ERROR` | 네이버 인증 서버 오류가 발생했습니다 | 네이버 API 장애 |

---

### 5.3 GET /api/auth/me — 현재 사용자 정보 조회

| 항목 | 내용 |
|------|------|
| **URL** | `/api/auth/me` |
| **Method** | GET |
| **인증** | Bearer Token (필수) |
| **설명** | 현재 로그인한 사용자의 프로필 정보와 크레딧 잔액을 조회한다. |
| **관련 FR** | FR-001, FR-007 |
| **관련 BP** | BP-AUTH-002, BP-PAY-001 |

#### Request Headers

| 헤더 | 필수 | 값 |
|------|------|-----|
| `Authorization` | 필수 | NextAuth 세션 쿠키 (자동 전송) 또는 `Bearer {nextAuthJWT}` |

#### Response — 성공 (200 OK)

```json
{
  "data": {
    "id": "user-id-abc123",
    "email": "user@kakao.com",
    "displayName": "홍길동",
    "provider": "kakao",
    "role": "user",
    "credit": 3,
    "creditNyang": 5,
    "createdAt": "2026-03-14T09:30:00+09:00"
  },
  "error": null
}
```

| 필드 | 타입 | 설명 |
|------|------|------|
| `id` | string | 사용자 ID (PostgreSQL) |
| `credit` | integer | 츄르 잔액 |
| `creditNyang` | integer | 냥 잔액 |
| `role` | string | 사용자 역할 (`user` / `admin`) |

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 |
|-----------|-----------|--------|
| 401 | `TOKEN_INVALID` | 유효하지 않은 인증 토큰입니다 |
| 401 | `TOKEN_EXPIRED` | 인증 토큰이 만료되었습니다 |

---

### 5.4 POST /api/members — 멤버 생성

| 항목 | 내용 |
|------|------|
| **URL** | `/api/members` |
| **Method** | POST |
| **인증** | Bearer Token (필수) |
| **설명** | 사주 분석 대상이 되는 멤버를 생성한다. 생성 후 AI 사주 분석 파이프라인이 자동으로 시작된다 (pipeline.status: ready → computing). |
| **관련 FR** | FR-002 |
| **관련 BP** | BP-SAJU-001 ~ BP-SAJU-006, BP-PIPELINE-001 |

#### Request Headers

| 헤더 | 필수 | 값 |
|------|------|-----|
| `Content-Type` | 필수 | `application/json` |
| `Authorization` | 필수 | NextAuth 세션 쿠키 (자동 전송) 또는 `Bearer {nextAuthJWT}` |

#### Request Body

```json
{
  "firstInfo": {
    "name": "홍길동",
    "relation": "본인",
    "birthDate": "1990-05-15",
    "birthTime": "14:00",
    "calendarType": "solar",
    "isLeapMonth": false,
    "gender": "M",
    "useYajasi": false
  }
}
```

| 필드 | 타입 | 필수 | 검증 규칙 | 설명 | BP 참조 |
|------|------|------|-----------|------|---------|
| `firstInfo.name` | string | 필수 | 1자 이상, trim 적용 | 이름 | SAJU-001-1 |
| `firstInfo.relation` | string | 선택 | `본인`, `배우자`, `연인`, `부모`, `자녀`, `친구`, `직접 입력` 중 택 1. 기본값: `본인` | 관계 | SAJU-001-2 |
| `firstInfo.birthDate` | string | 필수 | `YYYY-MM-DD` 형식. 범위: `1900-01-01` ~ `2100-09-23` | 생년월일 | SAJU-001-6 |
| `firstInfo.birthTime` | string | 선택 | `HH:MM` 형식 또는 null. 시간을 모르면 null | 태어난 시간 | SAJU-001-8, SAJU-001-9 |
| `firstInfo.calendarType` | string | 필수 | `solar` (양력) / `lunar` (음력). 기본값: `solar` | 양력/음력 | SAJU-001-4 |
| `firstInfo.isLeapMonth` | boolean | 조건부 | `calendarType`이 `lunar`일 때만 유효. 기본값: `false` | 윤달 여부 | SAJU-001-5 |
| `firstInfo.gender` | string | 필수 | `M` (남) / `F` (여). 기본값: `F` | 성별 | SAJU-001-3 |
| `firstInfo.useYajasi` | boolean | 선택 | `birthTime`이 자시(23:00~01:00) 해당 시에만 유효. 기본값: `false` | 야자시 적용 여부 | SAJU-003-1 ~ SAJU-003-4 |

**비즈니스 규칙:**

| 규칙 | 설명 | BP 참조 |
|------|------|---------|
| 음력 날짜 검증 | 음력 입력 시 lunisolar 라이브러리로 양력 변환 검증. 존재하지 않는 음력 날짜 시 400 에러 | SAJU-004-1, SAJU-004-2 |
| 야자시 조건부 표시 | `birthTime`이 23:00 이상이거나 자시(ID: 0) 선택 시에만 `useYajasi` 유효 | SAJU-003-2 |
| 파이프라인 자동 시작 | 멤버 생성 즉시 `pipeline.status = "ready"`, 서버에서 자동으로 AI 분석 시작 → `"computing"` | PIPELINE-001-1 ~ PIPELINE-001-3 |

#### Response — 성공 (201 Created)

```json
{
  "data": {
    "id": "member-id-abc123",
    "firstInfo": {
      "name": "홍길동",
      "relation": "본인",
      "birthDate": "1990-05-15",
      "birthTime": "14:00",
      "calendarType": "solar",
      "isLeapMonth": false,
      "gender": "M",
      "useYajasi": false
    },
    "pipeline": {
      "status": "ready"
    },
    "isPaid": false,
    "createdAt": "2026-03-14T10:00:00+09:00"
  },
  "error": null
}
```

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 400 | `VALIDATION_ERROR` | 입력 정보를 확인해주세요 | 필수 필드 누락, 형식 불일치 |
| 400 | `INVALID_LUNAR_DATE` | 해당 음력 날짜가 존재하지 않습니다 | 유효하지 않은 음력 날짜 |
| 400 | `BIRTH_DATE_OUT_OF_RANGE` | 생년월일은 1900-01-01 ~ 2100-09-23 범위여야 합니다 | 범위 초과 |
| 401 | `TOKEN_INVALID` | 유효하지 않은 인증 토큰입니다 | 인증 실패 |

---

### 5.5 GET /api/members — 멤버 목록 조회

| 항목 | 내용 |
|------|------|
| **URL** | `/api/members` |
| **Method** | GET |
| **인증** | Bearer Token (필수) |
| **설명** | 현재 사용자가 등록한 멤버 목록을 조회한다. 각 멤버의 사주 분석 상태(pipeline.status)와 결제 여부(isPaid)를 포함한다. |
| **관련 FR** | FR-002 |
| **관련 BP** | BP-SAJU-006 (SAJU-006-2), BP-PIPELINE-002 |

#### Request Headers

| 헤더 | 필수 | 값 |
|------|------|-----|
| `Authorization` | 필수 | NextAuth 세션 쿠키 (자동 전송) 또는 `Bearer {nextAuthJWT}` |

#### Response — 성공 (200 OK)

```json
{
  "data": [
    {
      "id": "member-id-abc123",
      "firstInfo": {
        "name": "홍길동",
        "relation": "본인",
        "birthDate": "1990-05-15",
        "birthTime": "14:00",
        "calendarType": "solar",
        "gender": "M"
      },
      "pipeline": {
        "status": "completed"
      },
      "isPaid": true,
      "createdAt": "2026-03-14T10:00:00+09:00"
    },
    {
      "id": "member-id-def456",
      "firstInfo": {
        "name": "김영희",
        "relation": "연인",
        "birthDate": "1992-08-20",
        "birthTime": null,
        "calendarType": "solar",
        "gender": "F"
      },
      "pipeline": {
        "status": "computing"
      },
      "isPaid": false,
      "createdAt": "2026-03-14T10:05:00+09:00"
    }
  ],
  "error": null
}
```

---

### 5.6 DELETE /api/members/{memberId} — 멤버 삭제

| 항목 | 내용 |
|------|------|
| **URL** | `/api/members/{memberId}` |
| **Method** | DELETE |
| **인증** | Bearer Token (필수) |
| **설명** | 멤버를 삭제한다. **Cascade 삭제**: 해당 멤버의 사주 결과 + 연결된 궁합 + 운세 기록이 모두 삭제된다. |
| **관련 FR** | FR-002 |
| **관련 BP** | BP-CONTENT-002 (CONTENT-002-3) |

#### Path Parameters

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `memberId` | string | 필수 | 삭제할 멤버 ID |

#### Response — 성공 (204 No Content)

응답 본문 없음.

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 403 | `FORBIDDEN` | 접근 권한이 없습니다 | 타 사용자의 멤버 삭제 시도 |
| 404 | `MEMBER_NOT_FOUND` | 멤버를 찾을 수 없습니다 | 존재하지 않는 memberId |

---

### 5.7 GET /api/saju/{memberId}/status — 사주 분석 상태 조회

| 항목 | 내용 |
|------|------|
| **URL** | `/api/saju/{memberId}/status` |
| **Method** | GET |
| **인증** | Bearer Token (필수) |
| **설명** | 멤버의 사주 AI 분석 파이프라인 상태를 조회한다. 클라이언트는 이 API를 폴링하여 분석 완료를 감지한다. |
| **관련 FR** | FR-003 |
| **관련 BP** | BP-PIPELINE-001 |

#### Path Parameters

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `memberId` | string | 필수 | 대상 멤버 ID |

#### Response — 성공 (200 OK)

```json
{
  "data": {
    "memberId": "member-id-abc123",
    "pipeline": {
      "status": "completed",
      "startedAt": "2026-03-14T10:00:05+09:00",
      "completedAt": "2026-03-14T10:00:35+09:00"
    },
    "isPaid": false
  },
  "error": null
}
```

| 필드 | 타입 | 설명 | BP 참조 |
|------|------|------|---------|
| `pipeline.status` | string | `ready` / `computing` / `completed` / `error` | PIPELINE-001-1 |
| `isPaid` | boolean | 사주 결과 결제 여부 | PAY-002-1 |

---

### 5.8 POST /api/saju/{memberId}/pay — 사주 결과 결제

| 항목 | 내용 |
|------|------|
| **URL** | `/api/saju/{memberId}/pay` |
| **Method** | POST |
| **인증** | Bearer Token (필수) |
| **설명** | 사주 결과 열람을 위해 1츄르를 차감한다. 결제 완료 후 `isPaid: true`로 전환되어 결과 열람이 가능해진다. |
| **관련 FR** | FR-003, FR-007 |
| **관련 BP** | BP-PAY-002 (PAY-002-1), BP-CONTENT-002 (CONTENT-002-1, CONTENT-002-2) |

#### Path Parameters

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `memberId` | string | 필수 | 대상 멤버 ID |

**비즈니스 규칙:**

| 규칙 | 설명 | BP 참조 |
|------|------|---------|
| 츄르 잔액 확인 | 사용자의 츄르 잔액이 1 이상이어야 한다 | PAY-002-1 |
| 분석 완료 확인 | `pipeline.status`가 `completed`여야 결제 가능 | PIPELINE-001-4 |
| 중복 결제 방지 | 이미 `isPaid: true`인 경우 409 Conflict 반환 | CONTENT-002-1 |
| 영구 해금 | 결제 후 재열람은 무료 | CONTENT-002-1 |

#### Response — 성공 (200 OK)

```json
{
  "data": {
    "memberId": "member-id-abc123",
    "isPaid": true,
    "creditDeducted": 1,
    "creditRemaining": 2
  },
  "error": null
}
```

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 409 | `ALREADY_PAID` | 이미 결제된 항목입니다 | isPaid가 이미 true |
| 422 | `INSUFFICIENT_CREDITS` | 츄르가 부족합니다. 충전 후 이용해주세요. | 츄르 잔액 0 |
| 422 | `ANALYSIS_NOT_COMPLETED` | 분석이 아직 완료되지 않았습니다 | pipeline.status가 completed가 아님 |

---

### 5.9 GET /api/saju/{memberId}/result — 사주 결과 조회

| 항목 | 내용 |
|------|------|
| **URL** | `/api/saju/{memberId}/result` |
| **Method** | GET |
| **인증** | Bearer Token (필수) |
| **설명** | 사주 분석 결과를 조회한다. `isPaid: true`인 경우에만 전체 결과를 반환한다. 미결제 시 403 반환. |
| **관련 FR** | FR-003 |
| **관련 BP** | BP-CONTENT-001, BP-CONTENT-002 |

#### Path Parameters

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `memberId` | string | 필수 | 대상 멤버 ID |

#### Response — 성공 (200 OK, isPaid: true)

```json
{
  "data": {
    "memberId": "member-id-abc123",
    "isPaid": true,
    "result": {
      "sajuPalza": {
        "yearPillar": { "cheongan": "경", "jiji": "오" },
        "monthPillar": { "cheongan": "신", "jiji": "사" },
        "dayPillar": { "cheongan": "갑", "jiji": "자" },
        "timePillar": { "cheongan": "임", "jiji": "신" }
      },
      "interpretation": "...",
      "personality": "...",
      "career": "...",
      "relationships": "...",
      "health": "...",
      "advice": "..."
    },
    "analyzedAt": "2026-03-14T10:00:35+09:00"
  },
  "error": null
}
```

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 403 | `PAYMENT_REQUIRED` | 결과 열람을 위해 1츄르 결제가 필요합니다 | isPaid: false |
| 404 | `MEMBER_NOT_FOUND` | 멤버를 찾을 수 없습니다 | 존재하지 않는 memberId |
| 422 | `ANALYSIS_NOT_COMPLETED` | 분석이 아직 완료되지 않았습니다 | pipeline.status != completed |

---

### 5.10 POST /api/gunghap — 궁합 분석 요청

| 항목 | 내용 |
|------|------|
| **URL** | `/api/gunghap` |
| **Method** | POST |
| **인증** | Bearer Token (필수) |
| **설명** | 두 멤버를 선택하여 궁합 분석을 요청한다. AI 분석 파이프라인이 자동 시작된다. |
| **관련 FR** | FR-004 |
| **관련 BP** | BP-PIPELINE-001 |

#### Request Body

```json
{
  "member1Id": "member-id-abc123",
  "member2Id": "member-id-def456"
}
```

| 필드 | 타입 | 필수 | 검증 규칙 | 설명 |
|------|------|------|-----------|------|
| `member1Id` | string | 필수 | 유효한 멤버 ID, 본인 소유 | 첫 번째 멤버 |
| `member2Id` | string | 필수 | 유효한 멤버 ID, 본인 소유, member1Id와 다른 값 | 두 번째 멤버 |

**비즈니스 규칙:**

| 규칙 | 설명 |
|------|------|
| 두 멤버 모두 본인 소유 | member1Id, member2Id 모두 현재 사용자의 멤버여야 한다 |
| 중복 조합 체크 | 동일한 멤버 조합의 궁합이 이미 존재하면 409 반환 |
| 파이프라인 자동 시작 | 생성 즉시 AI 분석 시작 |

#### Response — 성공 (201 Created)

```json
{
  "data": {
    "id": "gunghap-id-ghi789",
    "member1": {
      "id": "member-id-abc123",
      "name": "홍길동"
    },
    "member2": {
      "id": "member-id-def456",
      "name": "김영희"
    },
    "pipeline": {
      "status": "ready"
    },
    "isPaid": false,
    "createdAt": "2026-03-14T10:10:00+09:00"
  },
  "error": null
}
```

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 400 | `SAME_MEMBER_SELECTED` | 서로 다른 멤버를 선택해주세요 | member1Id == member2Id |
| 403 | `FORBIDDEN` | 접근 권한이 없습니다 | 타 사용자의 멤버 지정 |
| 404 | `MEMBER_NOT_FOUND` | 멤버를 찾을 수 없습니다 | 존재하지 않는 memberId |
| 409 | `GUNGHAP_ALREADY_EXISTS` | 동일한 멤버 조합의 궁합이 이미 존재합니다 | 중복 조합 |

---

### 5.11 GET /api/gunghap — 궁합 목록 조회

| 항목 | 내용 |
|------|------|
| **URL** | `/api/gunghap` |
| **Method** | GET |
| **인증** | Bearer Token (필수) |
| **설명** | 현재 사용자의 궁합 목록을 조회한다. |
| **관련 FR** | FR-004 |

#### Response — 성공 (200 OK)

```json
{
  "data": [
    {
      "id": "gunghap-id-ghi789",
      "member1": {
        "id": "member-id-abc123",
        "name": "홍길동"
      },
      "member2": {
        "id": "member-id-def456",
        "name": "김영희"
      },
      "pipeline": {
        "status": "completed"
      },
      "isPaid": false,
      "createdAt": "2026-03-14T10:10:00+09:00"
    }
  ],
  "error": null
}
```

---

### 5.12 POST /api/gunghap/{gunghapId}/pay — 궁합 결제

| 항목 | 내용 |
|------|------|
| **URL** | `/api/gunghap/{gunghapId}/pay` |
| **Method** | POST |
| **인증** | Bearer Token (필수) |
| **설명** | 궁합 결과 열람을 위해 1츄르를 차감한다. |
| **관련 FR** | FR-004, FR-007 |
| **관련 BP** | BP-PAY-002 (PAY-002-2), BP-CONTENT-002 (CONTENT-002-1) |

#### Path Parameters

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `gunghapId` | string | 필수 | 대상 궁합 ID |

**비즈니스 규칙:**

| 규칙 | 설명 | BP 참조 |
|------|------|---------|
| 츄르 잔액 확인 | 사용자의 츄르 잔액이 1 이상이어야 한다 | PAY-002-2 |
| 분석 완료 확인 | `pipeline.status`가 `completed`여야 결제 가능 | PIPELINE-001-4 |
| 중복 결제 방지 | 이미 `isPaid: true`인 경우 409 반환 | CONTENT-002-1 |

#### Response — 성공 (200 OK)

```json
{
  "data": {
    "gunghapId": "gunghap-id-ghi789",
    "isPaid": true,
    "creditDeducted": 1,
    "creditRemaining": 1
  },
  "error": null
}
```

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 409 | `ALREADY_PAID` | 이미 결제된 항목입니다 | isPaid가 이미 true |
| 422 | `INSUFFICIENT_CREDITS` | 츄르가 부족합니다. 충전 후 이용해주세요. | 츄르 잔액 0 |
| 422 | `ANALYSIS_NOT_COMPLETED` | 분석이 아직 완료되지 않았습니다 | pipeline.status != completed |

---

### 5.13 GET /api/gunghap/{gunghapId}/result — 궁합 결과 조회

| 항목 | 내용 |
|------|------|
| **URL** | `/api/gunghap/{gunghapId}/result` |
| **Method** | GET |
| **인증** | Bearer Token (필수) |
| **설명** | 궁합 분석 결과를 조회한다. `isPaid: true`인 경우에만 전체 결과를 반환한다. |
| **관련 FR** | FR-004 |
| **관련 BP** | BP-CONTENT-001, BP-CONTENT-002 |

#### Response — 성공 (200 OK, isPaid: true)

```json
{
  "data": {
    "gunghapId": "gunghap-id-ghi789",
    "isPaid": true,
    "member1": { "id": "member-id-abc123", "name": "홍길동" },
    "member2": { "id": "member-id-def456", "name": "김영희" },
    "result": {
      "overallScore": 85,
      "compatibility": "...",
      "strengths": "...",
      "challenges": "...",
      "advice": "..."
    },
    "analyzedAt": "2026-03-14T10:10:45+09:00"
  },
  "error": null
}
```

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 403 | `PAYMENT_REQUIRED` | 결과 열람을 위해 1츄르 결제가 필요합니다 | isPaid: false |
| 404 | `GUNGHAP_NOT_FOUND` | 궁합을 찾을 수 없습니다 | 존재하지 않는 gunghapId |

---

### 5.14 DELETE /api/gunghap/{gunghapId} — 궁합 삭제

| 항목 | 내용 |
|------|------|
| **URL** | `/api/gunghap/{gunghapId}` |
| **Method** | DELETE |
| **인증** | Bearer Token (필수) |
| **설명** | 궁합을 삭제한다. 본인이 생성한 궁합만 삭제 가능하다. |
| **관련 FR** | FR-004 |
| **관련 BP** | BP-ERROR-003 (403 처리) |

#### Response — 성공 (204 No Content)

응답 본문 없음.

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 403 | `FORBIDDEN` | 본인이 만든 궁합만 삭제할 수 있어요. | 타 사용자의 궁합 삭제 시도 |
| 404 | `GUNGHAP_NOT_FOUND` | 궁합을 찾을 수 없습니다 | 존재하지 않는 gunghapId |

---

### 5.15 POST /api/fortune/daily-senggibokduck — 일일운세 조회

| 항목 | 내용 |
|------|------|
| **URL** | `/api/fortune/daily-senggibokduck` |
| **Method** | POST |
| **인증** | Bearer Token (필수) |
| **설명** | 생기복덕법 8단계 기반 일일운세를 조회한다. 기본 결과(등급 + 제목 + 간단 메시지)는 무료이다. |
| **관련 FR** | FR-005 |
| **관련 BP** | BP-FORTUNE-001, BP-RESET-001 |

#### Request Body

```json
{
  "memberId": "member-id-abc123",
  "today": "2026-03-14"
}
```

| 필드 | 타입 | 필수 | 검증 규칙 | 설명 | BP 참조 |
|------|------|------|-----------|------|---------|
| `memberId` | string | 필수 | 유효한 멤버 ID, 본인 소유 | 운세 대상 멤버 | FORTUNE-001-2 |
| `today` | string | 필수 | `YYYY-MM-DD` 형식, KST 기준 오늘 날짜 | 운세 조회 날짜 | RESET-001-3 |

**비즈니스 규칙:**

| 규칙 | 설명 | BP 참조 |
|------|------|---------|
| 무료 제공 | 기본 운세(등급 + 제목 + 간단 메시지)는 무료 | FORTUNE-001-4 |
| 날짜 기준 | KST 00:00 기준으로 날짜가 리셋된다 | RESET-001-2 |
| 캐싱 | 동일 멤버 + 동일 날짜의 운세는 동일 결과 반환 (멱등) | |

#### Response — 성공 (200 OK)

```json
{
  "data": {
    "memberId": "member-id-abc123",
    "date": "2026-03-14",
    "fortuneLevel": "대길",
    "fortuneTitle": "생기",
    "fortuneEmoji": "🌟",
    "message": "새롭게 도전하고 싶은 일이 있다면 지금이 적기입니다.",
    "detailAvailable": true,
    "detailPaid": false
  },
  "error": null
}
```

| 필드 | 타입 | 설명 | BP 참조 |
|------|------|------|---------|
| `fortuneLevel` | string | 운세 등급: `대길`, `반길`, `소흉`, `대흉` | FORTUNE-001-1 |
| `fortuneTitle` | string | 운세 제목: `생기`, `천의`, `복덕`, `유혼`, `절체`, `귀혼`, `화해`, `절명` | FORTUNE-001-1 |
| `message` | string | 무료 간단 메시지 | FORTUNE-001-4 |
| `detailAvailable` | boolean | 상세 운세 존재 여부 | |
| `detailPaid` | boolean | 상세 운세 결제 여부 (1냥) | FORTUNE-001-5 |

---

### 5.16 GET /api/fortune/{memberId}/new-year-report/{year}/is-paid — 신년운세 결제 확인

| 항목 | 내용 |
|------|------|
| **URL** | `/api/fortune/{memberId}/new-year-report/{year}/is-paid` |
| **Method** | GET |
| **인증** | Bearer Token (필수) |
| **설명** | 특정 멤버의 해당 연도 신년운세 결제 여부를 확인한다. |
| **관련 FR** | FR-006 |
| **관련 BP** | BP-FORTUNE-002 (FORTUNE-002-2) |

#### Path Parameters

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `memberId` | string | 필수 | 대상 멤버 ID |
| `year` | integer | 필수 | 대상 연도 (예: 2026) |

#### Response — 성공 (200 OK)

```json
{
  "data": {
    "memberId": "member-id-abc123",
    "year": 2026,
    "isPaid": false,
    "hasReport": false
  },
  "error": null
}
```

| 필드 | 타입 | 설명 |
|------|------|------|
| `isPaid` | boolean | 신년운세 결제 여부 |
| `hasReport` | boolean | 신년운세 리포트 존재 여부 |

---

### 5.17 POST /api/fortune/{memberId}/new-year-report/{year} — 신년운세 생성/결제

| 항목 | 내용 |
|------|------|
| **URL** | `/api/fortune/{memberId}/new-year-report/{year}` |
| **Method** | POST |
| **인증** | Bearer Token (필수) |
| **설명** | 신년운세 AI 분석을 요청하고 츄르를 차감한다. 결제 + 분석이 하나의 트랜잭션으로 처리된다. |
| **관련 FR** | FR-006, FR-007 |
| **관련 BP** | BP-FORTUNE-002, BP-PAY-002 (PAY-002-5) |

#### Path Parameters

| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `memberId` | string | 필수 | 대상 멤버 ID |
| `year` | integer | 필수 | 대상 연도 (예: 2026) |

**비즈니스 규칙:**

| 규칙 | 설명 | BP 참조 |
|------|------|---------|
| 츄르 차감 | 신년운세는 유료 (츄르 차감) | PAY-002-5 |
| 중복 방지 | 동일 멤버 + 동일 연도의 신년운세가 이미 존재하면 409 반환 | |

#### Response — 성공 (200 OK)

```json
{
  "data": {
    "memberId": "member-id-abc123",
    "year": 2026,
    "isPaid": true,
    "creditDeducted": 1,
    "creditRemaining": 0,
    "pipeline": {
      "status": "computing"
    }
  },
  "error": null
}
```

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 409 | `ALREADY_PAID` | 이미 결제된 항목입니다 | 동일 연도 신년운세 이미 존재 |
| 422 | `INSUFFICIENT_CREDITS` | 츄르가 부족합니다. 충전 후 이용해주세요. | 츄르 잔액 부족 |

---

### 5.18 GET /api/credits/balance — 잔액 조회

| 항목 | 내용 |
|------|------|
| **URL** | `/api/credits/balance` |
| **Method** | GET |
| **인증** | Bearer Token (필수) |
| **설명** | 현재 사용자의 츄르 및 냥 잔액을 조회한다. |
| **관련 FR** | FR-007 |
| **관련 BP** | BP-PAY-001 (PAY-001-6) |

#### Response — 성공 (200 OK)

```json
{
  "data": {
    "credit": 3,
    "creditNyang": 5,
    "exchangeableChuru": 1,
    "exchangeRate": {
      "nyangPerChuru": 3
    }
  },
  "error": null
}
```

| 필드 | 타입 | 설명 | BP 참조 |
|------|------|------|---------|
| `credit` | integer | 츄르 잔액 | PAY-001-6 |
| `creditNyang` | integer | 냥 잔액 | PAY-001-6 |
| `exchangeableChuru` | integer | 현재 냥으로 환전 가능한 츄르 수 (= floor(creditNyang / 3)) | PAY-001-4 |
| `exchangeRate.nyangPerChuru` | integer | 환전 비율 (3냥 = 1츄르) | PAY-001-4 |

---

### 5.19 POST /api/credits/nyang/exchange — 냥→츄르 환전

| 항목 | 내용 |
|------|------|
| **URL** | `/api/credits/nyang/exchange` |
| **Method** | POST |
| **인증** | Bearer Token (필수) |
| **설명** | 보유한 냥을 츄르로 환전한다. 3냥 = 1츄르 비율로, 보유한 냥 전부를 환전한다. |
| **관련 FR** | FR-007 |
| **관련 BP** | BP-PAY-005 |

**비즈니스 규칙:**

| 규칙 | 설명 | BP 참조 |
|------|------|---------|
| 최소 냥 보유 | 3냥 이상 보유 시에만 환전 가능 | PAY-005-2 |
| 환전 비율 | 3냥 → 1츄르. 나머지 냥은 보존 | PAY-005-3 |
| 전량 환전 | 보유 냥 전부를 한 번에 환전 (예: 9냥 → 3츄르 + 0냥 잔여) | PAY-005-3 |

#### Response — 성공 (200 OK)

```json
{
  "data": {
    "exchanged": {
      "nyangUsed": 9,
      "churuGained": 3
    },
    "balance": {
      "credit": 6,
      "creditNyang": 0
    }
  },
  "error": null
}
```

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 422 | `INSUFFICIENT_NYANG` | 3냥 이상부터 츄르로 바꿀 수 있습니다 | 냥 잔액 3 미만 |

---

### 5.20 GET /api/payments/packages — 츄르 패키지 목록 조회

| 항목 | 내용 |
|------|------|
| **URL** | `/api/payments/packages` |
| **Method** | GET |
| **인증** | Bearer Token (필수) |
| **설명** | 구매 가능한 츄르 패키지 목록을 조회한다. |
| **관련 FR** | FR-008 |
| **관련 BP** | BP-PAY-003 |

#### Response — 성공 (200 OK)

```json
{
  "data": [
    {
      "id": "pkg-001",
      "name": "츄르 1개",
      "amount": 1,
      "bonus": 0,
      "nyang": 0,
      "price": 990,
      "isBest": false
    },
    {
      "id": "pkg-005",
      "name": "츄르 5개",
      "amount": 5,
      "bonus": 1,
      "nyang": 2,
      "price": 4950,
      "isBest": true
    },
    {
      "id": "pkg-010",
      "name": "츄르 10개",
      "amount": 10,
      "bonus": 3,
      "nyang": 5,
      "price": 9900,
      "isBest": false
    }
  ],
  "error": null
}
```

| 필드 | 타입 | 설명 | BP 참조 |
|------|------|------|---------|
| `amount` | integer | 기본 츄르 수량 | PAY-003-2 |
| `bonus` | integer | 보너스 츄르 수량 | PAY-003-2 |
| `nyang` | integer | 보너스 냥 수량 | PAY-003-2 |
| `price` | integer | 가격 (원) | PAY-003-2 |
| `isBest` | boolean | "BEST" 추천 태그 표시 여부 | PAY-003-3 |

---

### 5.21 POST /api/payments/checkout — 결제 요청 생성

| 항목 | 내용 |
|------|------|
| **URL** | `/api/payments/checkout` |
| **Method** | POST |
| **인증** | Bearer Token (필수) |
| **설명** | PG사 결제를 위한 결제 요청을 생성한다. 클라이언트는 반환된 결제 정보로 PG 결제 화면을 호출한다. |
| **관련 FR** | FR-008 |
| **관련 BP** | BP-PAY-003 (PAY-003-4), BP-ERROR-002 |

#### Request Body

```json
{
  "packageId": "pkg-005",
  "returnUrl": "https://albichae.com/payment/complete"
}
```

| 필드 | 타입 | 필수 | 검증 규칙 | 설명 | BP 참조 |
|------|------|------|-----------|------|---------|
| `packageId` | string | 필수 | 유효한 패키지 ID | 구매할 츄르 패키지 ID | PAY-003-4 |
| `returnUrl` | string | 필수 | URL 형식 | 결제 완료 후 돌아올 URL | PAY-003-4 |

**비즈니스 규칙:**

| 규칙 | 설명 | BP 참조 |
|------|------|---------|
| 이중 결제 방지 | 결제 진행 중 결제 버튼을 비활성화 (클라이언트 측) | ERROR-002-2 |

#### Response — 성공 (200 OK)

```json
{
  "data": {
    "orderId": "order-id-xyz789",
    "packageId": "pkg-005",
    "amount": 4950,
    "pgPaymentKey": "pg-payment-key-abc",
    "pgRedirectUrl": "https://pg-provider.com/pay?key=...",
    "expiresAt": "2026-03-14T10:30:00+09:00"
  },
  "error": null
}
```

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 404 | `PACKAGE_NOT_FOUND` | 해당 패키지를 찾을 수 없습니다 | 유효하지 않은 packageId |

---

### 5.22 POST /api/payments/webhook — PG 결제 완료 webhook

| 항목 | 내용 |
|------|------|
| **URL** | `/api/payments/webhook` |
| **Method** | POST |
| **인증** | PG사 서명 검증 (NextAuth 세션 인증 아님) |
| **설명** | PG사가 결제 완료 시 호출하는 webhook. 결제 확인 후 츄르 + 보너스 츄르 + 냥을 사용자 계정에 충전한다. |
| **관련 FR** | FR-008 |
| **관련 BP** | BP-PAY-003 (PAY-003-5) |

#### Request Body (PG사 규격에 따름)

```json
{
  "orderId": "order-id-xyz789",
  "paymentKey": "pg-payment-key-abc",
  "status": "DONE",
  "amount": 4950,
  "approvedAt": "2026-03-14T10:15:30+09:00",
  "signature": "PG사_서명_값"
}
```

**비즈니스 규칙:**

| 규칙 | 설명 | BP 참조 |
|------|------|---------|
| 서명 검증 | PG사 서명 값을 검증하여 위변조를 방지한다 | AUTHZ-005 |
| 즉시 충전 | 결제 완료 확인 즉시 해당 패키지의 츄르 + 보너스 츄르 + 냥 충전 | PAY-003-5 |
| 멱등성 | 동일 orderId에 대한 중복 webhook 호출 시 재충전하지 않는다 | |
| 비동기 확인 | 결제 중 오류 시 서버에서 결제 결과를 비동기 확인하여 반영 | ERROR-002-1 |

#### Response — 성공 (200 OK)

```json
{
  "data": {
    "orderId": "order-id-xyz789",
    "status": "completed",
    "credited": {
      "churu": 6,
      "nyang": 2
    }
  },
  "error": null
}
```

#### Response — 실패

| HTTP 상태 | 에러 코드 | 메시지 | 상황 |
|-----------|-----------|--------|------|
| 400 | `INVALID_SIGNATURE` | 서명 검증에 실패했습니다 | PG사 서명 불일치 |
| 404 | `ORDER_NOT_FOUND` | 주문을 찾을 수 없습니다 | 존재하지 않는 orderId |
| 409 | `ORDER_ALREADY_PROCESSED` | 이미 처리된 주문입니다 | 중복 webhook 호출 |

---

## 6. 에러 코드 테이블

### 6.1 인증/인가 에러

| 에러 코드 | HTTP 상태 | 사용자 메시지 | 설명 | BP 참조 |
|-----------|-----------|-------------|------|---------|
| `TOKEN_INVALID` | 401 | 로그인이 필요합니다 | NextAuth 세션 토큰 무효 | BP-ERROR-003 |
| `TOKEN_EXPIRED` | 401 | 로그인이 필요합니다 | NextAuth 세션 토큰 만료 | BP-ERROR-003 |
| `FORBIDDEN` | 403 | 접근 권한이 없습니다 | 타 사용자 데이터 접근 | BP-ERROR-003 |
| `INVALID_AUTH_CODE` | 400 | 로그인에 실패했습니다. 다시 시도해주세요. | OAuth Authorization Code 무효 | |
| `INVALID_ACCESS_TOKEN` | 401 | 로그인에 실패했습니다. 다시 시도해주세요. | 소셜 로그인 Access Token 무효 | |

### 6.2 유효성 검증 에러

| 에러 코드 | HTTP 상태 | 사용자 메시지 | 설명 | BP 참조 |
|-----------|-----------|-------------|------|---------|
| `VALIDATION_ERROR` | 400 | 입력 정보를 확인해주세요 | 필드 검증 실패 (details 포함) | BP-ERROR-003 |
| `INVALID_LUNAR_DATE` | 400 | 해당 음력 날짜가 존재하지 않습니다 | 유효하지 않은 음력 날짜 | BP-SAJU-004 |
| `BIRTH_DATE_OUT_OF_RANGE` | 400 | 생년월일은 1900-01-01 ~ 2100-09-23 범위여야 합니다 | 날짜 범위 초과 | BP-SAJU-004 |
| `SAME_MEMBER_SELECTED` | 400 | 서로 다른 멤버를 선택해주세요 | 궁합에 동일 멤버 지정 | |

### 6.3 비즈니스 로직 에러

| 에러 코드 | HTTP 상태 | 사용자 메시지 | 설명 | BP 참조 |
|-----------|-----------|-------------|------|---------|
| `INSUFFICIENT_CREDITS` | 422 | 츄르가 부족합니다. 충전 후 이용해주세요. | 츄르 잔액 부족 | BP-PAY-002 |
| `INSUFFICIENT_NYANG` | 422 | 3냥 이상부터 츄르로 바꿀 수 있습니다 | 냥 환전 시 잔액 부족 | BP-PAY-005 |
| `ALREADY_PAID` | 409 | 이미 결제된 항목입니다 | 중복 결제 시도 | BP-CONTENT-002 |
| `ANALYSIS_NOT_COMPLETED` | 422 | 분석이 아직 완료되지 않았습니다 | pipeline.status != completed 상태에서 결제/열람 시도 | BP-PIPELINE-001 |
| `PAYMENT_REQUIRED` | 403 | 결과 열람을 위해 1츄르 결제가 필요합니다 | isPaid: false 상태에서 결과 열람 시도 | BP-CONTENT-001 |
| `MEMBER_NOT_FOUND` | 404 | 멤버를 찾을 수 없습니다 | 존재하지 않는 멤버 ID | |
| `GUNGHAP_NOT_FOUND` | 404 | 궁합을 찾을 수 없습니다 | 존재하지 않는 궁합 ID | |
| `GUNGHAP_ALREADY_EXISTS` | 409 | 동일한 멤버 조합의 궁합이 이미 존재합니다 | 중복 궁합 생성 시도 | |
| `PACKAGE_NOT_FOUND` | 404 | 해당 패키지를 찾을 수 없습니다 | 유효하지 않은 결제 패키지 ID | |
| `ORDER_NOT_FOUND` | 404 | 주문을 찾을 수 없습니다 | 존재하지 않는 주문 ID | |
| `ORDER_ALREADY_PROCESSED` | 409 | 이미 처리된 주문입니다 | 중복 webhook 호출 | |

### 6.4 시스템 에러

| 에러 코드 | HTTP 상태 | 사용자 메시지 | 설명 | BP 참조 |
|-----------|-----------|-------------|------|---------|
| `INTERNAL_SERVER_ERROR` | 500 | 일시적인 오류가 발생했습니다 | 예상치 못한 서버 오류 | BP-ERROR-003 |
| `OAUTH_PROVIDER_ERROR` | 502 | 로그인에 실패했습니다. 다시 시도해주세요. | 소셜 로그인 제공자 장애 | |
| `AI_ENGINE_ERROR` | 502 | 분석 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요. | AI 분석 엔진 장애 | BP-PIPELINE-001 |
| `PG_ERROR` | 502 | 결제 처리 중 오류가 발생했습니다 | PG사 연동 장애 | BP-ERROR-002 |
| `INVALID_SIGNATURE` | 400 | 서명 검증에 실패했습니다 | PG webhook 서명 불일치 | |
| `RATE_LIMIT_EXCEEDED` | 429 | 요청이 너무 많습니다. 잠시 후 다시 시도해주세요. | Rate Limit 초과 | |

---

## 7. Rate Limiting 정책

### 7.1 전체 정책

| 항목 | 내용 |
|------|------|
| 적용 위치 | Next.js API Middleware / Vercel Edge |
| 식별 기준 | NextAuth 세션 userId + IP |
| 응답 헤더 | `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` |
| 초과 시 응답 | `429 Too Many Requests` |
| 알고리즘 | Sliding Window |
| 클라이언트 재시도 | 지수 백오프 (1초/2초/4초, 최대 3회) |

### 7.2 엔드포인트별 제한

| 대상 | 제한 | 비고 |
|------|------|------|
| 전체 API (기본) | 100 req/min (인증 사용자 기준) | UID + IP 기준 |
| `GET/POST /api/auth/callback/kakao` | 10 req/min | 무차별 대입 방지 |
| `GET/POST /api/auth/callback/naver` | 10 req/min | 무차별 대입 방지 |
| `POST /api/members` | 10 req/min | 멤버 대량 생성 방지 |
| `POST /api/saju/{memberId}/pay` | 5 req/min | 이중 결제 방지 |
| `POST /api/gunghap/{gunghapId}/pay` | 5 req/min | 이중 결제 방지 |
| `POST /api/credits/nyang/exchange` | 5 req/min | 환전 남용 방지 |
| `POST /api/payments/checkout` | 5 req/min | 결제 남용 방지 |
| `POST /api/payments/webhook` | 50 req/min | PG 호출 수용 (IP 화이트리스트 병행) |
| `POST /api/fortune/daily-senggibokduck` | 30 req/min | AI 분석 부하 방지 |

### 7.3 Rate Limit 응답 헤더

| 헤더 | 설명 | 예시 |
|------|------|------|
| `X-RateLimit-Limit` | 허용된 최대 요청 수 | `100` |
| `X-RateLimit-Remaining` | 남은 요청 수 | `95` |
| `X-RateLimit-Reset` | 제한 초기화 시각 (Unix timestamp) | `1710389400` |
| `Retry-After` | 재시도 가능 시각 (초, 429 응답 시만) | `30` |

### 7.4 Rate Limit 초과 응답 예시

```json
{
  "data": null,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "요청이 너무 많습니다. 잠시 후 다시 시도해주세요."
  }
}
```

---

## 8. API 변경 관리

### 8.1 버저닝 정책

| 항목 | 내용 |
|------|------|
| 현재 버전 | 단일 버전 (MVP, `/api` 경로) |
| 향후 버저닝 | Breaking Change 발생 시 `/api/v2` 도입 검토 |
| Deprecation 기간 | 새 버전 릴리스 후 6개월 |

### 8.2 Breaking Change 정의

아래 변경은 Breaking Change로 간주하며, 새 API 버전이 필요하다.

| 변경 유형 | 예시 |
|-----------|------|
| 필드 삭제 | 기존 응답에서 필드 제거 |
| 필드 타입 변경 | string → integer |
| 필수 필드 추가 | 기존 선택 → 필수 |
| URL 변경 | 엔드포인트 경로 변경 |
| 에러 코드 변경 | 기존 에러 코드 변경/삭제 |
| 동작 변경 | 기존 동작과 다른 결과 |

### 8.3 Non-Breaking Change (하위 호환)

| 변경 유형 | 예시 |
|-----------|------|
| 선택 필드 추가 | 응답에 새 필드 추가 (기존 필드 유지) |
| 새 엔드포인트 추가 | 기존 엔드포인트 영향 없음 |
| 새 에러 코드 추가 | 기존 에러 코드 유지 |

### 8.4 API 변경 로그

| 날짜 | 버전 | 변경 유형 | 변경 내용 | 영향 범위 |
|------|------|-----------|-----------|-----------|
| 2026-03-14 | v1 | 신규 | API 설계서 초안 작성 (전체 22개 엔드포인트) | 전체 |

---

## 부록

### A. API 엔드포인트 — FR 매핑 요약

| FR ID | 기능명 | 관련 API 엔드포인트 |
|-------|--------|---------------------|
| FR-001 | 소셜 로그인 | `GET/POST /api/auth/callback/kakao`, `GET/POST /api/auth/callback/naver`, `GET /api/auth/me` |
| FR-002 | 멤버 관리 | `POST /api/members`, `GET /api/members`, `DELETE /api/members/{memberId}` |
| FR-003 | 사주 분석 | `GET /api/saju/{memberId}/status`, `POST /api/saju/{memberId}/pay`, `GET /api/saju/{memberId}/result` |
| FR-004 | 궁합 분석 | `POST /api/gunghap`, `GET /api/gunghap`, `POST /api/gunghap/{gunghapId}/pay`, `GET /api/gunghap/{gunghapId}/result`, `DELETE /api/gunghap/{gunghapId}` |
| FR-005 | 일일운세 | `POST /api/fortune/daily-senggibokduck` |
| FR-006 | 신년운세 | `GET /api/fortune/{memberId}/new-year-report/{year}/is-paid`, `POST /api/fortune/{memberId}/new-year-report/{year}` |
| FR-007 | 포인트 시스템 | `GET /api/credits/balance`, `POST /api/credits/nyang/exchange` |
| FR-008 | 결제 | `GET /api/payments/packages`, `POST /api/payments/checkout`, `POST /api/payments/webhook` |

### B. BP (비즈니스 정책) — API 매핑 요약

| BP ID | 정책명 | 관련 API |
|-------|--------|----------|
| BP-AUTH | 인증/권한 | Auth API 전체, 모든 API의 Authorization 헤더 |
| BP-PAY | 과금/결제 | Credits API, Payments API, Saju pay, Gunghap pay, Fortune 신년운세 |
| BP-CONTENT | 콘텐츠 접근/해금 | Saju result, Gunghap result, Fortune daily |
| BP-RESET | 데이터 리셋 | Fortune daily (today 파라미터, KST 기준) |
| BP-ERROR | 에러 처리 | 모든 API 에러 응답 |
| BP-SAJU | 사주 입력 데이터 | `POST /api/members` (firstInfo 검증) |
| BP-PIPELINE | AI 분석 파이프라인 | Saju status, Gunghap pipeline.status |
| BP-FORTUNE | 운세 | Fortune API 전체 |

### C. 참조 문서

| 문서 | 경로 |
|------|------|
| 서비스 기획서 | `00-기획/서비스기획서.md` |
| 비즈니스 정책서 | `00-기획/비즈니스정책서.md` |
| 요구사항 명세서 (SRS) | `01-요구사항분석/요구사항명세서-SRS.md` |
| 시스템 아키텍처 설계서 | `02-시스템설계/시스템아키텍처설계서-SAD.md` |
| 데이터베이스 설계서 | `02-시스템설계/데이터베이스설계서.md` |
| 화면 설계서 | `02-시스템설계/화면설계서.md` |
