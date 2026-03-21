# 시스템 아키텍처 설계서 (SAD - System Architecture Document)

| 항목 | 내용 |
|------|------|
| **프로젝트명** | ALBICHAE (AI 사주/궁합/운세 서비스) |
| **문서 버전** | v1.0 |
| **작성일** | 2026-03-14 |
| **작성자** | - |
| **승인자** | - |
| **문서 상태** | 초안 |

---

## 1. 문서 개요

### 1.1 목적

본 문서는 ALBICHAE(AI 사주/궁합/운세 서비스)의 시스템 아키텍처를 정의하고, 주요 기술적 결정 사항과 설계 원칙을 기술한다. 개발팀이 시스템의 전체 구조를 이해하고 일관된 방향으로 개발을 수행할 수 있도록 한다.

### 1.2 범위

- 시스템 전체 아키텍처 구조 및 구성 요소
- 기술 스택 선정 및 근거
- 배포 아키텍처 및 인프라 구성
- 비기능 요구사항에 대한 아키텍처 대응 전략
- 외부 시스템 통합 패턴

### 1.3 참조 문서

| 문서명 | 버전 | 비고 |
|--------|------|------|
| 서비스 기획서 | v1.0 | 서비스 컨셉, MVP 스코프 정의 |
| 비즈니스 정책서 | v1.0 | 비즈니스 동작 규칙 (BP-AUTH~BP-FORTUNE) |
| 요구사항 명세서 (SRS) | v1.0 | 기능/비기능 요구사항 (FR-001~FR-008, NFR-001~NFR-011) |
| 유스케이스 명세서 | v1.0 | UC 상세 시나리오 |
| 요구사항 추적 매트릭스 (RTM) | v1.0 | 요구사항 추적 |

### 1.4 변경 이력

| 버전 | 날짜 | 작성자 | 변경 내용 |
|------|------|--------|-----------|
| v0.1 | 2026-03-14 | - | 초안 작성 |
| v1.0 | 2026-03-14 | - | 최종 승인 |

### 1.5 용어 정의

| 용어 | 정의 |
|------|------|
| 츄르 | 서비스 내 유료 포인트. 1츄르 = 990원. 사주/궁합 1건 이용에 1츄르 소요 |
| 냥 | 서비스 내 보너스 포인트. 3냥 = 1츄르로 환전 가능 |
| 사주팔자 | 생년월일시를 천간·지지 8글자로 변환한 것 |
| 생기복덕법 | 8단계로 일일 운세를 판단하는 전통 방식 |
| 야자시 | 자시(23:00~01:00) 중 23:00~00:00의 날짜 귀속 판별 기준 |
| pipeline.status | AI 분석 진행 상태 (ready/computing/completed/error) |
| 멤버 | 사주 분석 대상이 되는 사람 (본인, 배우자, 연인, 부모, 자녀, 친구 등) |
| Serverless | 서버 인프라를 직접 관리하지 않는 클라우드 실행 모델 |
| Edge Function | CDN 엣지에서 실행되는 서버리스 함수 (Vercel Edge Runtime) |
| Neon | 서버리스 PostgreSQL 호스팅 서비스. 자동 확장, 브랜칭 지원 |
| Drizzle ORM | TypeScript 네이티브 ORM. 타입 안전 쿼리 빌더, 경량 |
| NextAuth.js | Next.js 전용 인증 라이브러리. OAuth Provider 다수 지원 |

---

## 2. 아키텍처 개요

### 2.1 아키텍처 스타일 선택

#### 선택된 아키텍처 스타일

**Serverless (Vercel + Neon PostgreSQL)**

#### 후보 아키텍처 스타일 비교

| 평가 항목 | Serverless (Vercel + Neon) | Monolithic (VPS) | Microservices (K8s) |
|-----------|----------------------------|-------------------|---------------------|
| 구현 복잡도 | 낮음 | 낮음 | 높음 |
| 초기 비용 | 매우 낮음 (종량제) | 중간 (월정액) | 높음 |
| 확장성 | 높음 (자동) | 낮음 (수동) | 높음 (수동 설정) |
| 운영 부담 | 매우 낮음 | 높음 | 매우 높음 |
| 팀 역량 적합성 | 높음 | 높음 | 낮음 |
| Cold Start 영향 | 있음 | 없음 | 없음 |
| 벤더 종속 | 중간 (표준 기술 기반) | 낮음 | 낮음 |
| **종합 적합도** | **최적** | 적합 | 과잉 |

#### 선택 근거

1. **MVP 우선**: 소규모 팀이 인프라 관리 없이 비즈니스 로직에 집중할 수 있다
2. **종량제 비용**: 초기 트래픽이 적은 MVP 단계에서 고정 비용을 최소화한다
3. **자동 확장**: Vercel Serverless Functions와 Neon이 트래픽 증가를 자동으로 처리한다
4. **개발 속도**: Next.js API Routes + Drizzle ORM으로 풀스택을 단일 프레임워크에서 개발 가능하다
5. **관리형 서비스 활용**: 인증(NextAuth.js), DB(Neon PostgreSQL), API(Vercel Serverless)를 관리형으로 사용하여 운영 부담을 최소화한다
6. **표준 기술 기반**: PostgreSQL + OAuth 표준으로 벤더 종속을 최소화하고 마이그레이션 유연성을 확보한다

### 2.2 아키텍처 원칙

| 원칙 | 설명 | 적용 방법 |
|------|------|-----------|
| Serverless First | 서버 인프라를 직접 관리하지 않는다 | Vercel Serverless Functions, Neon Serverless PostgreSQL 활용 |
| 관심사 분리 | 프레젠테이션, 비즈니스 로직, 데이터 접근을 분리 | Next.js 페이지 / API Routes / Drizzle ORM Repository 레이어 |
| API 우선 설계 | 모든 비즈니스 로직은 API를 통해 접근 | Next.js API Routes를 단일 API 게이트웨이로 활용 |
| 비동기 처리 | AI 분석 등 오래 걸리는 작업은 비동기로 처리 | API Route 비동기 처리 + PostgreSQL 상태 관리 |
| 보안 기본 내장 | 모든 API는 인증을 기본으로 요구 | NextAuth.js 세션 검증 미들웨어 |
| 비용 최적화 | 종량제 기반으로 사용한 만큼만 비용 지출 | Neon 서버리스 자동 스케일링, AI API 호출 캐싱 |

### 2.3 시스템 컨텍스트 다이어그램

시스템과 외부 시스템/액터 간의 관계를 나타낸다.

```mermaid
flowchart TB
    subgraph 사용자
        U1[일반 사용자<br/>웹 브라우저 / 모바일 브라우저]
        U2[관리자<br/>웹 브라우저]
    end

    subgraph 외부 시스템
        KAKAO[카카오 OAuth]
        NAVER[네이버 OAuth]
        GOOGLE[Google OAuth]
        NEON[(Neon PostgreSQL<br/>서버리스 DB)]
        OPENAI[OpenAI API<br/>GPT-4o]
        PG[PG 결제<br/>토스페이먼츠]
    end

    SYS["ALBICHAE<br/>AI 사주/궁합/운세 서비스"]

    U1 -->|HTTPS 접속| SYS
    U2 -->|HTTPS 접속| SYS
    SYS -->|소셜 로그인 인증 (NextAuth.js)| KAKAO
    SYS -->|소셜 로그인 인증 (NextAuth.js)| NAVER
    SYS -->|소셜 로그인 인증 (NextAuth.js)| GOOGLE
    SYS -->|데이터 읽기/쓰기 (Drizzle ORM)| NEON
    SYS -->|사주/궁합/운세 AI 분석 요청| OPENAI
    SYS -->|결제 처리 요청| PG

    style SYS fill:#4A90D9,color:#fff,stroke:#2C5F8A
```

### 2.4 컨테이너 다이어그램

시스템 내부의 주요 컨테이너(어플리케이션, 데이터 저장소 등)를 나타낸다.

```mermaid
flowchart TB
    subgraph 클라이언트
        WEB[Next.js Web App<br/>App Router + React 18<br/>Vercel 호스팅]
    end

    subgraph "Vercel 플랫폼"
        SSR[SSR/SSG 렌더링<br/>Next.js Server Components]
        API_ROUTES[Next.js API Routes<br/>REST API 엔드포인트<br/>인증 검증, 비즈니스 로직<br/>비동기 AI 분석 처리]
        NEXTAUTH[NextAuth.js<br/>소셜 로그인 3종<br/>세션 관리]
    end

    subgraph "데이터베이스"
        NEON_DB[(Neon PostgreSQL<br/>서버리스 DB<br/>사용자/멤버/사주/궁합<br/>운세/결제 데이터)]
    end

    subgraph "외부 서비스"
        OPENAI_API[OpenAI API<br/>GPT-4o<br/>사주/궁합/운세 분석]
        PG_API[PG API<br/>토스페이먼츠<br/>결제 처리]
    end

    WEB -->|HTTPS / REST| API_ROUTES
    WEB -->|SSR 요청| SSR
    SSR -->|Drizzle ORM| NEON_DB
    API_ROUTES -->|세션 검증| NEXTAUTH
    API_ROUTES -->|Drizzle ORM| NEON_DB
    API_ROUTES -->|AI 분석 호출| OPENAI_API
    API_ROUTES -->|결제 요청| PG_API
    PG_API -->|결제 Webhook| API_ROUTES
    NEXTAUTH -->|OAuth| WEB

    style WEB fill:#0070F3,color:#fff
    style API_ROUTES fill:#4A90D9,color:#fff
    style NEXTAUTH fill:#8B5CF6,color:#fff
    style NEON_DB fill:#5BA85B,color:#fff
```

### 2.5 컴포넌트 다이어그램

Next.js API Routes 내부의 주요 모듈/컴포넌트 구성을 나타낸다.

```mermaid
flowchart TB
    subgraph "Next.js API Routes (app/api/)"
        subgraph "Middleware Layer"
            AUTH_MW[Auth Middleware<br/>NextAuth.js 세션 검증]
            RATE_MW[Rate Limiter<br/>API 호출 제한]
            ERROR_MW[Error Handler<br/>글로벌 에러 처리]
        end

        subgraph "Route Handlers"
            AUTH_H[/api/auth/*<br/>로그인/회원가입/세션]
            MEMBER_H[/api/members/*<br/>멤버 CRUD]
            SAJU_H[/api/saju/*<br/>사주 분석 트리거/결과]
            GUNGHAP_H[/api/gunghap/*<br/>궁합 분석 트리거/결과]
            FORTUNE_H[/api/fortune/*<br/>일일운세/신년운세]
            CREDIT_H[/api/credits/*<br/>츄르/냥 조회/환전]
            PAYMENT_H[/api/payment/*<br/>결제 요청/확인]
            ADMIN_H[/api/admin/*<br/>관리자 기능]
        end

        subgraph "Service Layer"
            AUTH_SVC[AuthService<br/>인증/인가 로직]
            MEMBER_SVC[MemberService<br/>멤버 관리 로직]
            SAJU_SVC[SajuService<br/>사주 분석 로직]
            GUNGHAP_SVC[GunghapService<br/>궁합 분석 로직]
            FORTUNE_SVC[FortuneService<br/>운세 계산 로직]
            CREDIT_SVC[CreditService<br/>포인트 관리 로직]
            PAYMENT_SVC[PaymentService<br/>결제 처리 로직]
        end

        subgraph "Data Access Layer"
            DB_CLIENT[Drizzle ORM Client<br/>Neon Serverless Driver]
        end

        subgraph "External Clients"
            AI_CLIENT[OpenAI Client<br/>GPT-4o API 호출]
            PG_CLIENT[PG Client<br/>토스페이먼츠 SDK]
            LUNISOLAR[Lunisolar 라이브러리<br/>양력/음력 변환]
        end
    end

    AUTH_MW --> AUTH_H
    AUTH_MW --> MEMBER_H
    AUTH_MW --> SAJU_H
    AUTH_MW --> GUNGHAP_H
    AUTH_MW --> FORTUNE_H
    AUTH_MW --> CREDIT_H
    AUTH_MW --> PAYMENT_H
    AUTH_MW --> ADMIN_H

    AUTH_H --> AUTH_SVC
    MEMBER_H --> MEMBER_SVC
    SAJU_H --> SAJU_SVC
    GUNGHAP_H --> GUNGHAP_SVC
    FORTUNE_H --> FORTUNE_SVC
    CREDIT_H --> CREDIT_SVC
    PAYMENT_H --> PAYMENT_SVC

    AUTH_SVC --> DB_CLIENT
    MEMBER_SVC --> DB_CLIENT
    MEMBER_SVC --> LUNISOLAR
    SAJU_SVC --> DB_CLIENT
    SAJU_SVC --> AI_CLIENT
    GUNGHAP_SVC --> DB_CLIENT
    GUNGHAP_SVC --> AI_CLIENT
    FORTUNE_SVC --> DB_CLIENT
    FORTUNE_SVC --> AI_CLIENT
    FORTUNE_SVC --> LUNISOLAR
    CREDIT_SVC --> DB_CLIENT
    PAYMENT_SVC --> DB_CLIENT
    PAYMENT_SVC --> PG_CLIENT

    style AUTH_MW fill:#E8A838,color:#fff
    style RATE_MW fill:#E8A838,color:#fff
    style AUTH_SVC fill:#4A90D9,color:#fff
    style MEMBER_SVC fill:#4A90D9,color:#fff
    style SAJU_SVC fill:#4A90D9,color:#fff
    style GUNGHAP_SVC fill:#4A90D9,color:#fff
    style FORTUNE_SVC fill:#4A90D9,color:#fff
    style CREDIT_SVC fill:#4A90D9,color:#fff
    style PAYMENT_SVC fill:#4A90D9,color:#fff
    style DB_CLIENT fill:#5BA85B,color:#fff
    style AI_CLIENT fill:#8B5CF6,color:#fff
```

### 2.6 AI 분석 파이프라인 시퀀스 다이어그램

사주/궁합 AI 분석의 비동기 처리 흐름을 나타낸다.

```mermaid
sequenceDiagram
    actor User as 사용자
    participant Web as Next.js Web
    participant API as API Routes
    participant DB as Neon PostgreSQL
    participant AI as OpenAI GPT-4o

    User->>Web: 멤버 등록 (이름, 생년월일시 입력)
    Web->>API: POST /api/members
    API->>API: NextAuth.js 세션 검증
    API->>API: 입력 유효성 검증 (양력/음력, 야자시 등)
    API->>DB: 멤버 레코드 생성 (pipeline_status: "ready")
    DB-->>API: 멤버 ID 반환
    API-->>Web: 201 Created (memberId)

    Note over API,AI: API Route 내 비동기 AI 분석 시작 (waitUntil)

    API->>DB: pipeline_status → "computing" 업데이트
    API->>AI: 사주팔자 분석 요청 (GPT-4o)

    alt AI 분석 성공
        AI-->>API: 분석 결과 반환
        API->>DB: 분석 결과 저장 + pipeline_status → "completed"
    else AI 분석 실패
        AI-->>API: 오류 응답
        API->>DB: pipeline_status → "error"
    end

    User->>Web: 사주 결과 확인 시도
    Web->>API: GET /api/saju/{memberId}
    API->>DB: 멤버 + 분석 결과 조회

    alt 분석 완료 & 미결제
        DB-->>API: status: completed, is_paid: false
        API-->>Web: 결제 필요 안내
        Web-->>User: 결제 페이지 이동 (1츄르)
    else 분석 완료 & 결제 완료
        DB-->>API: status: completed, is_paid: true
        API-->>Web: 분석 결과 전체 반환
        Web-->>User: 사주 결과 표시
    else 분석 중
        DB-->>API: status: computing
        API-->>Web: 분석 중 상태 반환
        Web-->>User: 로딩 스피너 표시
    end
```

---

## 3. 기술 스택 선정

### 3.1 기술 스택 요약

| 영역 | 선정 기술 | 버전 | 선정 근거 |
|------|-----------|------|-----------|
| **프론트엔드** | | | |
| Framework | Next.js (App Router) | 14.x | SSR/SSG 지원, API Routes 내장, Vercel 최적 통합 |
| 언어 | TypeScript | 5.x | 타입 안전성, 개발 생산성 향상 |
| 상태 관리 | Zustand | 4.x | 경량, 보일러플레이트 최소, React 18 호환 |
| 스타일링 | Tailwind CSS | 3.x | 유틸리티 퍼스트, 빠른 UI 개발, 번들 사이즈 최적화 |
| UI 컴포넌트 | shadcn/ui | - | Tailwind 기반, 커스터마이징 자유도 높음, 접근성 내장 |
| HTTP 클라이언트 | ky (fetch 래퍼) | 1.x | Next.js fetch 호환, 재시도/인터셉터 내장 |
| 폼 관리 | React Hook Form + Zod | 7.x / 3.x | 성능 최적화, 스키마 기반 유효성 검증 |
| 차트 | Recharts | 2.x | React 네이티브, 반응형, 경량 |
| **백엔드** | | | |
| API Server | Next.js API Routes | 14.x | 프론트엔드와 동일 프로젝트, 배포 단순화 |
| Runtime | Node.js | 20.x LTS | Next.js 호환, Vercel Serverless 지원 |
| ORM | Drizzle ORM | 0.30.x | TypeScript 네이티브, 경량, 타입 안전 쿼리 빌더 |
| DB Driver | @neondatabase/serverless | 0.9.x | Neon Serverless Driver, WebSocket 기반 연결 |
| 유효성 검증 | Zod | 3.x | TypeScript 네이티브, 런타임 + 타입 검증 통합 |
| 날짜/음력 변환 | lunisolar | - | 양력/음력 변환, 한국 전통 역법 지원 |
| **인증** | | | |
| Auth Provider | NextAuth.js (Auth.js) | 5.x | Next.js 네이티브 통합, OAuth Provider 다수 지원 |
| 소셜 로그인 | 카카오/네이버/구글 | - | BP-AUTH-001 요구사항 |
| **데이터베이스** | | | |
| Primary DB | Neon Serverless PostgreSQL | 16.x | 서버리스 자동 확장, 브랜칭, 표준 SQL |
| Schema 관리 | Drizzle Kit | 0.22.x | 스키마 마이그레이션, push/pull 지원 |
| **AI** | | | |
| AI 엔진 | OpenAI API (GPT-4o) | 최신 | 한국어 사주/궁합 분석 품질, 프롬프트 엔지니어링 유연성 |
| **결제** | | | |
| PG | 토스페이먼츠 | - | 국내 결제 수단 지원, 개발자 친화적 API |
| **호스팅/배포** | | | |
| 프론트엔드 + API 호스팅 | Vercel | - | Next.js 공식 호스팅, Edge Network, 자동 배포, Serverless Functions |
| **모니터링** | | | |
| 에러 추적 | Sentry | - | 프론트/백엔드 에러 통합 추적, 소스맵 지원 |
| 분석 | Google Analytics 4 | - | 사용자 행동 분석, 전환 추적 |
| 로깅 | Vercel Logs + Sentry | - | Vercel 함수 로그, 에러 추적 통합 |

### 3.2 프론트엔드 기술 선정 상세

| 평가 항목 | Next.js 14 | Nuxt 3 (Vue) | Create React App |
|-----------|------------|--------------|------------------|
| SSR/SSG 지원 | 5 (App Router 내장) | 5 | 1 (CSR만) |
| API Routes 내장 | 5 | 4 | 0 |
| Vercel 통합 | 5 (공식) | 3 | 2 |
| 생태계 | 5 | 4 | 5 |
| 학습 곡선 | 4 | 4 | 5 |
| 팀 역량 | 5 | 3 | 4 |
| SEO 최적화 | 5 | 5 | 2 |
| **가중 합계** | **4.7** | **3.9** | **2.7** |

### 3.3 데이터베이스 기술 선정 상세

| 평가 항목 | Neon PostgreSQL | Supabase (PostgreSQL) | Firestore (NoSQL) |
|-----------|-----------------|----------------------|-------------------|
| 서버리스 확장 | 5 (자동 autoscaling) | 4 (수동 설정) | 5 (자동) |
| SQL 쿼리 지원 | 5 (표준 PostgreSQL) | 5 (표준 PostgreSQL) | 2 (제한적) |
| 트랜잭션 | 5 (완전 ACID) | 5 (완전 ACID) | 3 (제한적) |
| Drizzle ORM 호환 | 5 (네이티브 드라이버) | 4 (호환) | 1 (미지원) |
| 브랜칭 (개발 편의) | 5 (DB 브랜칭 내장) | 2 (없음) | 2 (에뮬레이터) |
| 비용 (MVP) | 5 (무료 티어 넉넉) | 4 (무료 티어) | 5 (무료 티어) |
| 벤더 독립성 | 5 (표준 PostgreSQL) | 4 (PostgreSQL 기반) | 2 (Google 종속) |
| **가중 합계** | **5.0** | **4.0** | **2.9** |

> Neon PostgreSQL의 서버리스 autoscaling과 DB 브랜칭 기능이 MVP 개발에 최적이다. 표준 PostgreSQL이므로 향후 다른 PostgreSQL 호스팅으로 마이그레이션이 용이하고, Drizzle ORM과의 네이티브 통합으로 타입 안전한 쿼리를 작성할 수 있다.

### 3.4 불채택 기술 및 사유

| 영역 | 불채택 기술 | 불채택 사유 |
|------|-------------|-------------|
| 프론트엔드 | CRA (Create React App) | SSR/SSG 미지원, SEO 불리, API Routes 미내장 |
| 프론트엔드 | Nuxt 3 (Vue) | 팀 Vue 경험 부족, Vercel 통합도 Next.js 대비 낮음 |
| 백엔드 | Express + EC2 | 서버 관리 필요, 오토스케일링 직접 구성, MVP에 과잉 |
| 백엔드 | NestJS | 풀 프레임워크 수준의 보일러플레이트, MVP에 과잉 |
| DB | Firestore (NoSQL) | 복잡한 쿼리 제한, JOIN 미지원, 스키마리스로 데이터 정합성 관리 어려움 |
| DB | MongoDB Atlas | NoSQL 한계 (JOIN, 트랜잭션), PostgreSQL 대비 표준 SQL 미지원 |
| 인증 | Firebase Auth | Firebase 생태계 종속, NextAuth.js 대비 Next.js 통합성 열세, 카카오/네이버 Custom Token 추가 구현 필요 |
| 호스팅 | AWS EC2/ECS | 인프라 관리 부담, MVP 단계 비용 비효율 |
| AI | Claude API | 사주/궁합 도메인에서 GPT-4o 대비 한국어 프롬프트 튜닝 레퍼런스 부족 |

---

## 4. 배포 아키텍처

### 4.1 배포 다이어그램

```mermaid
flowchart TB
    subgraph 인터넷
        USER[사용자<br/>웹/모바일 브라우저]
        DNS[DNS<br/>도메인 라우팅]
    end

    subgraph "Vercel 플랫폼"
        EDGE[Vercel Edge Network<br/>글로벌 CDN<br/>정적 자산 캐싱]
        SSR_NODE[Serverless Functions<br/>SSR 렌더링<br/>API Routes 실행]
        NEXTAUTH_SVC[NextAuth.js<br/>소셜 로그인 처리<br/>세션 관리]
        CRON_SVC[Vercel Cron Jobs<br/>일일운세 리셋 (00:00 KST)]
    end

    subgraph "데이터베이스"
        NEON_SVC[(Neon PostgreSQL<br/>서버리스 DB<br/>자동 확장)]
    end

    subgraph "외부 API"
        OPENAI_SVC[OpenAI API<br/>GPT-4o 모델]
        PG_SVC[PG 결제 API<br/>토스페이먼츠]
        KAKAO_SVC[카카오 OAuth]
        NAVER_SVC[네이버 OAuth]
        GOOGLE_SVC[Google OAuth]
    end

    subgraph "모니터링"
        SENTRY[Sentry<br/>에러 추적]
        GA4[Google Analytics 4<br/>사용자 분석]
    end

    USER -->|HTTPS| DNS
    DNS --> EDGE
    EDGE -->|정적 자산| EDGE
    EDGE -->|동적 요청| SSR_NODE
    SSR_NODE -->|세션 검증| NEXTAUTH_SVC
    SSR_NODE -->|Drizzle ORM| NEON_SVC
    SSR_NODE -->|AI 분석| OPENAI_SVC
    SSR_NODE -->|결제 요청| PG_SVC
    PG_SVC -->|결제 Webhook| SSR_NODE
    NEXTAUTH_SVC -->|OAuth| KAKAO_SVC
    NEXTAUTH_SVC -->|OAuth| NAVER_SVC
    NEXTAUTH_SVC -->|OAuth| GOOGLE_SVC
    CRON_SVC -->|일일운세 리셋| NEON_SVC
    SSR_NODE -->|에러 보고| SENTRY

    style EDGE fill:#0070F3,color:#fff
    style SSR_NODE fill:#0070F3,color:#fff
    style NEXTAUTH_SVC fill:#8B5CF6,color:#fff
    style CRON_SVC fill:#0070F3,color:#fff
    style NEON_SVC fill:#5BA85B,color:#fff
    style OPENAI_SVC fill:#8B5CF6,color:#fff
```

### 4.2 환경 구성

| 환경 | 용도 | URL 패턴 | 인프라 | 데이터 |
|------|------|----------|--------|--------|
| **Local** | 개발자 로컬 개발 | localhost:3000 | Next.js dev + Neon Dev 브랜치 | Neon 브랜치 데이터 |
| **Preview** | PR별 프리뷰 | pr-{n}.albichae.vercel.app | Vercel Preview + Neon Preview 브랜치 | Preview 브랜치 데이터 |
| **Staging** | QA 및 UAT | stg.albichae.com | Vercel Preview + Neon Staging 브랜치 | 테스트 데이터 |
| **Production** | 실서비스 운영 | albichae.com | Vercel Production + Neon Main 브랜치 | 실 데이터 |

#### 환경별 상세 구성

| 구성 요소 | Local | Preview/Staging | Production |
|-----------|-------|-----------------|------------|
| Next.js | dev server | Vercel Serverless | Vercel Serverless |
| NextAuth.js | 로컬 세션 | Vercel 환경변수 | Vercel 환경변수 |
| Neon PostgreSQL | Dev 브랜치 | Preview/Staging 브랜치 | Main 브랜치 |
| Drizzle ORM | 로컬 연결 | Neon Serverless Driver | Neon Serverless Driver |
| OpenAI API | Mock / 테스트 키 | 테스트 키 (비용 제한) | 운영 키 |
| PG 결제 | 미사용 | 테스트 모드 | 라이브 모드 |
| 도메인/SSL | 자체 서명 | Vercel 자동 인증서 | Vercel 자동 인증서 |
| 에러 추적 | 콘솔 로그 | Sentry (Dev) | Sentry (Prod) |

#### Neon 데이터베이스 브랜칭 전략

| Neon 브랜치 | 환경 | 데이터 정책 | 비고 |
|-------------|------|-------------|------|
| dev | Local, Preview | 자유 삭제/생성 | 개발용 브랜치, Main에서 분기 |
| staging | Staging | 운영 스키마 동일 | QA 검증용, Main에서 분기 |
| main | Production | 엄격한 마이그레이션 관리 | 실 서비스 데이터 |

> Neon의 브랜칭 기능을 활용하여 환경별 독립된 데이터베이스를 운영한다. 각 브랜치는 Main 브랜치에서 copy-on-write로 분기되어 스토리지 비용을 최소화한다.

### 4.3 CI/CD 파이프라인

```mermaid
flowchart LR
    subgraph "소스 관리"
        GIT[GitHub Repository]
    end

    subgraph "CI 파이프라인 (GitHub Actions)"
        LINT[ESLint + Prettier<br/>코드 품질 검사]
        TYPE[TypeScript<br/>타입 체크]
        TEST[Vitest<br/>단위/통합 테스트]
        BUILD[Next.js Build<br/>빌드 검증]
    end

    subgraph "CD 파이프라인"
        PREVIEW[Vercel Preview<br/>PR별 자동 배포<br/>+ Neon Preview 브랜치]
        MIGRATE[Drizzle Kit<br/>DB 마이그레이션]
        VERCEL_PROD[Vercel Production<br/>main 브랜치 자동 배포]
    end

    GIT -->|Push / PR| LINT
    LINT --> TYPE
    TYPE --> TEST
    TEST --> BUILD
    BUILD -->|PR| PREVIEW
    BUILD -->|main 머지| MIGRATE
    MIGRATE --> VERCEL_PROD

    style LINT fill:#E8A838,color:#fff
    style TEST fill:#4A90D9,color:#fff
    style PREVIEW fill:#5BA85B,color:#fff
    style VERCEL_PROD fill:#5BA85B,color:#fff
    style MIGRATE fill:#4A90D9,color:#fff
```

#### CI 단계 상세

| 단계 | 도구 | 트리거 조건 | 실패 시 동작 |
|------|------|-------------|--------------|
| 코드 품질 검사 | ESLint + Prettier | PR 생성, Push | PR 머지 차단 |
| 타입 체크 | tsc --noEmit | PR 생성, Push | PR 머지 차단 |
| 단위 테스트 | Vitest | PR 생성, Push | PR 머지 차단 |
| 빌드 검증 | next build | PR 생성, Push | PR 머지 차단 |
| 커버리지 확인 | Vitest coverage | PR 생성 | 80% 미만 시 경고 |

#### CD 단계 상세

| 환경 | 대상 | 트리거 | 배포 방식 | 롤백 |
|------|------|--------|-----------|------|
| Preview | Vercel + Neon 브랜치 | PR 생성/업데이트 | 자동 (Vercel + Neon Preview 브랜치) | PR 닫기 시 자동 삭제 |
| Production | Vercel + Neon Main | main 머지 시 자동 | Drizzle Kit 마이그레이션 → Vercel 배포 | Vercel Instant Rollback + DB 롤백 스크립트 |

---

## 5. 아키텍처 결정 기록 (ADR)

### 5.1 ADR 목록

| ADR ID | 제목 | 상태 | 날짜 |
|--------|------|------|------|
| ADR-001 | 데이터베이스로 Neon PostgreSQL 선정 (vs Firestore) | 승인 | 2026-03-14 |
| ADR-002 | 인증 방식으로 NextAuth.js 선정 (vs Firebase Auth) | 승인 | 2026-03-14 |
| ADR-003 | AI 분석을 API Route 비동기 처리로 구현 | 승인 | 2026-03-14 |
| ADR-004 | 프론트엔드/백엔드 통합 프레임워크로 Next.js 선정 | 승인 | 2026-03-14 |
| ADR-005 | 결제 시스템 PG 연동 방식 결정 | 승인 | 2026-03-14 |

---

### ADR-001: 데이터베이스로 Neon PostgreSQL 선정 (vs Firestore)

| 항목 | 내용 |
|------|------|
| **ADR ID** | ADR-001 |
| **상태** | 승인 (Accepted) |
| **날짜** | 2026-03-14 |
| **의사결정자** | 기술 리드 |

**컨텍스트**

ALBICHAE의 주요 데이터(사용자, 멤버, 사주 결과, 궁합 결과, 운세, 포인트)를 저장할 데이터베이스를 선정해야 한다. 결제/포인트 관련 트랜잭션 정합성이 중요하고, 관리자 통계 쿼리도 필요하다.

**결정**

주 데이터베이스로 **Neon Serverless PostgreSQL + Drizzle ORM**을 채택한다.

**근거**

- 선택지 1: **Neon PostgreSQL** — 서버리스 자동 확장, 표준 SQL/ACID 트랜잭션, DB 브랜칭으로 환경 분리, 무료 티어 넉넉함 (0.5 GiB 스토리지, 190 compute hours/월). Drizzle ORM과 네이티브 통합으로 타입 안전 쿼리.
- 선택지 2: **Firestore (NoSQL)** — 서버리스 자동 확장, 실시간 리스너 지원. 단, 복잡한 쿼리(JOIN, 다중 필터) 제한, 트랜잭션 제한, Google 벤더 종속.
- 선택지 3: **Supabase (PostgreSQL)** — 표준 PostgreSQL, 인증/스토리지 통합. 단, Neon 대비 서버리스 autoscaling 열세, DB 브랜칭 미지원.

Neon PostgreSQL을 선정한 이유: 결제/포인트 처리에서 ACID 트랜잭션이 필수적이며, Drizzle ORM과의 네이티브 통합으로 TypeScript 타입 안전성을 확보한다. DB 브랜칭으로 PR별 독립된 데이터베이스를 제공하여 개발/QA 효율을 극대화한다. 표준 PostgreSQL이므로 향후 다른 호스팅으로 마이그레이션이 용이하다.

**결과**

- 긍정적: ACID 트랜잭션으로 결제/포인트 정합성 보장, 표준 SQL로 복잡한 관리자 통계 쿼리 지원, DB 브랜칭으로 환경 분리 용이, 벤더 독립성 확보
- 부정적: 실시간 리스너 미지원 (폴링으로 대체), Firestore 대비 초기 스키마 설계 필요
- 중립적: Drizzle ORM의 스키마 정의가 곧 타입 정의이므로 스키마 관리 오버헤드가 최소화됨

---

### ADR-002: 인증 방식으로 NextAuth.js 선정 (vs Firebase Auth)

| 항목 | 내용 |
|------|------|
| **ADR ID** | ADR-002 |
| **상태** | 승인 (Accepted) |
| **날짜** | 2026-03-14 |
| **의사결정자** | 기술 리드 |

**컨텍스트**

ALBICHAE는 카카오/네이버/구글 3종의 소셜 로그인을 지원해야 한다(BP-AUTH-001). 인증 토큰 관리, 세션 유지, 보안 정책 등을 포함한 인증 시스템을 구축해야 한다.

**결정**

**NextAuth.js (Auth.js v5)**를 인증 시스템으로 채택한다. 카카오/네이버/구글 OAuth Provider를 NextAuth.js로 통합하고, 세션 정보는 JWT 기반으로 관리한다.

**근거**

- 선택지 1: **NextAuth.js** — Next.js 네이티브 통합, 카카오/네이버/구글 OAuth Provider 직접 지원, JWT/DB 세션 선택 가능, API Route 미들웨어 자연스러운 통합. Drizzle ORM 어댑터로 PostgreSQL에 세션/계정 저장 가능.
- 선택지 2: **Firebase Auth** — 소셜 로그인 통합, ID Token 자동 관리. 단, 카카오/네이버는 Custom Token 방식 추가 구현 필요, Firebase 생태계 종속, NextAuth.js 대비 Next.js 통합성 열세.
- 선택지 3: **자체 JWT 구현** — 완전한 커스터마이징 가능. 단, 보안 취약점 위험, 토큰 관리 로직 직접 구현, 개발 기간 증가.

NextAuth.js를 선정한 이유: Next.js App Router와의 네이티브 통합으로 미들웨어, Server Components, API Routes에서 일관된 세션 접근이 가능하다. 카카오/네이버/구글 OAuth Provider를 별도 Custom Token 없이 직접 지원하여 구현 복잡도를 최소화한다. Drizzle ORM 어댑터를 통해 PostgreSQL에 계정/세션을 저장하여 데이터베이스 일원화가 가능하다.

**결과**

- 긍정적: Next.js 네이티브 통합, 카카오/네이버/구글 OAuth 직접 지원, JWT 기반 세션으로 서버리스 환경 최적화, Firebase 종속 제거
- 부정적: DB 레벨 보안 규칙 미지원 (API 레벨에서 인가 처리 필요)
- 중립적: `getServerSession()` / `auth()` 함수를 통한 서버 사이드 세션 검증 미들웨어 구현 필요

---

### ADR-003: AI 분석을 API Route 비동기 처리로 구현

| 항목 | 내용 |
|------|------|
| **ADR ID** | ADR-003 |
| **상태** | 승인 (Accepted) |
| **날짜** | 2026-03-14 |
| **의사결정자** | 기술 리드 |

**컨텍스트**

사주/궁합 AI 분석은 OpenAI GPT-4o API 호출로 처리되며, 응답 시간이 5~30초 소요된다(NFR-001). 이 시간 동안 사용자를 동기적으로 대기시키면 UX가 크게 저하되고, Vercel Serverless Function의 실행 시간 제한(무료: 10초, Pro: 60초)에 걸릴 수 있다.

**결정**

AI 분석을 **Next.js API Route 내 비동기 처리 (waitUntil)**로 구현한다. 멤버 생성 API에서 즉시 응답 후 백그라운드에서 AI 분석을 수행하고, 분석 상태는 `pipeline_status` 컬럼으로 관리한다(BP-PIPELINE-001).

**근거**

- 선택지 1: **API Route 비동기 처리 (waitUntil)** — Vercel의 `waitUntil()` API를 활용하여 응답 반환 후 백그라운드에서 AI 분석 실행. 별도 인프라 불필요, 단일 코드베이스 유지. Vercel Pro 기준 최대 300초 백그라운드 실행.
- 선택지 2: **API Route 동기 처리** — 단순 구현. 단, Vercel 실행 시간 제한에 걸릴 위험, 긴 대기 시간으로 UX 저하.
- 선택지 3: **별도 큐/워커 서비스** — 재시도/지연 처리 유연. 단, 추가 인프라 비용 및 운영 복잡성, MVP에 과잉.

API Route 비동기 처리를 선정한 이유: Vercel `waitUntil()` API로 응답 반환 후 백그라운드 작업을 실행할 수 있어, 별도 Cloud Functions/Worker 인프라 없이 단일 코드베이스에서 비동기 AI 분석을 구현 가능하다. 분석 상태를 PostgreSQL에 기록하여 클라이언트에서 폴링으로 확인한다.

**결과**

- 긍정적: UX 향상 (즉시 멤버 등록 완료, 백그라운드 분석), 단일 코드베이스 유지, 별도 인프라 불필요
- 부정적: 클라이언트에서 분석 완료를 폴링으로 감지해야 함, Vercel Pro 플랜 필요 (300초 백그라운드)
- 중립적: 분석 실패 시 `pipeline_status: "error"` 처리 및 재시도 UI 구현 필요

---

### ADR-004: 프론트엔드/백엔드 통합 프레임워크로 Next.js 선정

| 항목 | 내용 |
|------|------|
| **ADR ID** | ADR-004 |
| **상태** | 승인 (Accepted) |
| **날짜** | 2026-03-14 |
| **의사결정자** | 기술 리드 |

**컨텍스트**

ALBICHAE는 SSR/SSG가 필요한 마케팅 페이지(SEO)와 SPA 형태의 서비스 페이지를 모두 포함한다. 소규모 팀이 프론트엔드와 백엔드 API를 동시에 개발해야 하므로 개발 효율성이 중요하다.

**결정**

**Next.js 14 (App Router)**를 프론트엔드 + API 서버로 채택한다. Vercel에 배포하여 호스팅과 CDN을 통합한다.

**근거**

- 선택지 1: **Next.js 14** — App Router의 Server Components로 성능 최적화, API Routes로 백엔드 통합, Vercel 원클릭 배포. 단, App Router 학습 곡선.
- 선택지 2: **React + Express** — 프론트/백 분리로 유연함. 단, 두 개의 프로젝트 관리, 배포 파이프라인 이중화.
- 선택지 3: **Remix** — SSR 우수, 데이터 로딩 패턴 직관적. 단, 생태계 규모 Next.js 대비 작음, Vercel 최적화 수준 열세.

**결과**

- 긍정적: 단일 프로젝트로 풀스택 개발, TypeScript 통합, Vercel 자동 배포/프리뷰
- 부정적: App Router의 Server Components/Client Components 구분에 대한 학습 필요
- 중립적: AI 분석 같은 장시간 작업은 waitUntil() 비동기 처리로 API Route 실행 시간 제한을 회피

---

### ADR-005: 결제 시스템 PG 연동 방식 결정

| 항목 | 내용 |
|------|------|
| **ADR ID** | ADR-005 |
| **상태** | 승인 (Accepted) |
| **날짜** | 2026-03-14 |
| **의사결정자** | 기술 리드 |

**컨텍스트**

ALBICHAE는 츄르 패키지 구매를 위한 결제 기능이 필요하다(FR-008). 소액 결제(990원~)가 주 패턴이며, 카드/간편결제를 지원해야 한다.

**결정**

**토스페이먼츠**를 PG로 선정하고, 결제 확인은 **서버 사이드 Webhook**으로 처리한다. Webhook 수신은 Next.js API Route로 구현한다.

**근거**

- 선택지 1: **토스페이먼츠** — 개발자 친화적 API, 우수한 문서, 테스트 모드 지원, 소액 결제 수수료 합리적. 단, 국내 한정.
- 선택지 2: **아임포트 (PortOne)** — 다중 PG 통합, PG 교체 용이. 단, 중간 레이어로 인한 추가 복잡성.
- 선택지 3: **Stripe** — 글로벌 표준, 강력한 API. 단, 국내 결제 수단(카카오페이 등) 직접 미지원.

**결과**

- 긍정적: 클라이언트에서 결제 UI 위젯 호출, 서버에서 Webhook으로 결제 확인/포인트 충전을 분리하여 이중 결제 방지
- 부정적: PG사 변경 시 클라이언트/서버 모두 수정 필요
- 중립적: 결제 Webhook 수신을 API Route로 구현하여 단일 코드베이스 내에서 안정적 처리. PostgreSQL 트랜잭션으로 결제/포인트 충전 정합성 보장

---

## 6. 비기능 요구사항 대응 설계

### 6.1 성능 (Performance)

#### 성능 목표 (SRS NFR-001~003 기준)

| 지표 | 목표 값 | 측정 방법 |
|------|---------|-----------|
| API 응답 시간 - 단순 조회 (P95) | < 200ms | Vercel Analytics, Sentry |
| API 응답 시간 - AI 분석 트리거 (P95) | < 500ms (분석 시작만) | Vercel Analytics |
| AI 분석 완료 시간 | < 30초 | Vercel Logs + Sentry |
| 동시 접속자 수 (CCU) | 500명 | 부하 테스트 (k6) |
| 처리량 (Throughput) | 100 req/s | 부하 테스트 |
| 페이지 초기 로딩 | < 2초 | Lighthouse |
| LCP (Largest Contentful Paint) | < 2.5초 | Web Vitals |

#### 캐싱 전략

| 캐시 대상 | 캐시 위치 | TTL | 무효화 전략 |
|-----------|-----------|-----|-------------|
| 정적 페이지 (마케팅, 랜딩) | Vercel Edge CDN | ISR (1시간) | 재배포 시 자동 갱신 |
| 정적 자산 (JS/CSS/이미지/폰트) | Vercel Edge CDN | 1년 (immutable) | 파일 해시 기반 캐시 버스팅 |
| 사주 분석 결과 | PostgreSQL (불변 데이터) | 영구 (변경 없음) | 해당 없음 (한번 생성 후 불변) |
| 궁합 분석 결과 | PostgreSQL (불변 데이터) | 영구 (변경 없음) | 해당 없음 |
| 일일운세 결과 | PostgreSQL + 날짜 키 | 24시간 (KST 자정까지) | 매일 00:00 KST에 Vercel Cron Job으로 리셋 |
| OpenAI 프롬프트 템플릿 | 환경변수 / 코드 내 상수 | 배포 수명 | 배포 시 갱신 |
| NextAuth.js 세션 | JWT (HttpOnly Cookie) | 30일 (갱신) | NextAuth.js 자동 관리 |

#### 데이터베이스 최적화 (Neon PostgreSQL + Drizzle ORM)

| 최적화 항목 | 적용 전략 | 상세 |
|-------------|-----------|------|
| 인덱스 설계 | 적절한 인덱스 생성 | `members.user_id`, `saju_results.member_id`, `fortunes.date_key` 등 |
| 쿼리 최적화 | Drizzle ORM SELECT | 필요한 컬럼만 SELECT, JOIN 최적화 |
| 커넥션 관리 | Neon Serverless Driver | `@neondatabase/serverless` WebSocket 기반 연결, 커넥션 풀 불필요 |
| 데이터 분리 | 요약/상세 테이블 분리 | AI 분석 결과는 요약/상세로 분리하여 목록 조회 시 요약만 로드 |
| 트랜잭션 | PostgreSQL 트랜잭션 | 결제/포인트 처리 시 ACID 트랜잭션으로 정합성 보장 |
| 마이그레이션 | Drizzle Kit | 스키마 변경을 코드로 관리, 롤백 스크립트 자동 생성 |

#### AI API 호출 최적화

| 최적화 항목 | 적용 전략 | 상세 |
|-------------|-----------|------|
| 프롬프트 캐싱 | 동일 입력 캐시 | 같은 생년월일시의 기본 사주 분석은 캐시 활용 (PostgreSQL) |
| 토큰 최적화 | 프롬프트 압축 | 시스템 프롬프트를 최적화하여 입력 토큰 수 최소화 |
| 모델 선택 | 용도별 분리 | 일일운세: GPT-4o-mini (빠르고 저렴), 사주/궁합: GPT-4o (정확도 우선) |
| 동시성 제한 | 세마포어 패턴 | API Route 내 동시 실행 수 제한으로 OpenAI API Rate Limit 방지 |
| 재시도 | 지수 백오프 | API 429/500 에러 시 1초/2초/4초 간격 재시도 (최대 3회) |

### 6.2 보안 (Security)

#### 인증/인가 아키텍처

```mermaid
flowchart LR
    CLIENT[클라이언트<br/>Next.js Web] -->|1. 소셜 로그인| NAUTH[NextAuth.js<br/>카카오/네이버/구글]
    NAUTH -->|2. JWT 세션 쿠키 발급| CLIENT
    CLIENT -->|3. API 요청<br/>Cookie: next-auth.session-token| API[Next.js API Routes]
    API -->|4. 세션 검증<br/>auth() / getServerSession()| NAUTH
    API -->|5. userId 기반 데이터 접근<br/>WHERE user_id = session.userId| DB[(Neon PostgreSQL)]

    subgraph "보안 계층"
        API_SEC[API 레벨<br/>NextAuth.js 세션 검증 미들웨어]
        QUERY_SEC[쿼리 레벨<br/>Drizzle ORM WHERE 조건으로 사용자 데이터 격리]
    end
```

#### 보안 계층별 대응

| 계층 | 위협 | 대응 방안 |
|------|------|-----------|
| 네트워크 | DDoS, 중간자 공격 | Vercel Edge Network (자동 DDoS 방어), TLS 자동 적용 |
| 인증 | 무차별 대입, 토큰 탈취 | NextAuth.js CSRF 보호 내장, JWT 세션 HttpOnly Cookie, Rate Limiting |
| 인가 | 권한 상승, IDOR | API 미들웨어 세션 검증, Drizzle ORM WHERE 조건으로 사용자 데이터 격리, RBAC 검증 |
| 입력 | XSS, Prompt Injection | Zod 스키마 검증, React 자동 이스케이프, CSP 헤더 |
| 데이터 | 정보 유출 | Neon PostgreSQL 기본 암호화 (at-rest), TLS (in-transit), 개인정보 최소 수집 |
| 결제 | 이중 결제, 결제 위조 | 서버 사이드 Webhook 검증, 결제 키 서명 확인, 멱등성 키 |
| API | 남용, 과도한 호출 | Rate Limiting (IP/사용자별), API Key 관리 |
| AI | Prompt Injection | 시스템 프롬프트 분리, 사용자 입력 새니타이징 |

#### 데이터 접근 제어 설계 원칙

API 미들웨어와 Drizzle ORM 쿼리 조건을 조합하여 데이터 접근을 제어한다.

```typescript
// 1. NextAuth.js 세션 검증 미들웨어 (withAuth)
export async function withAuth(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  }
  return session;
}

// 2. Drizzle ORM WHERE 조건으로 사용자 데이터 격리
const members = await db
  .select()
  .from(membersTable)
  .where(eq(membersTable.userId, session.user.id)); // 본인 데이터만 조회

// 3. 관리자 권한 검증
export async function withAdmin(req: NextRequest) {
  const session = await auth();
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }
  return session;
}
```

#### 데이터 보호

| 대상 | 보호 방식 | 상세 |
|------|-----------|------|
| 전송 중 데이터 | TLS 1.2+ | Vercel, Neon 모두 HTTPS 강제 |
| 저장 데이터 | Neon 기본 암호화 | PostgreSQL at-rest AES-256 암호화 |
| 비밀번호 | NextAuth.js OAuth 방식 | 소셜 로그인 전용, 비밀번호 미저장 |
| API 키 | 환경변수 | Vercel Environment Variables (Encrypted) |
| PG 시크릿 키 | 환경변수 | Vercel Environment Variables (Encrypted) |
| 개인정보 (생년월일) | 최소 수집 | 사주 분석에 필요한 최소 정보만 수집, 탈퇴 시 완전 삭제 |

### 6.3 확장성 (Scalability) — NFR-009 대응

#### 자동 확장 구성

| 컴포넌트 | 확장 방식 | 상세 |
|----------|-----------|------|
| Next.js (Vercel) | 자동 서버리스 확장 | 요청 증가 시 Serverless Function 인스턴스 자동 생성 |
| Neon PostgreSQL | 자동 확장 (Autoscaling) | 컴퓨팅 리소스 자동 조절, 유휴 시 scale-to-zero로 비용 절감 |

#### Vercel Serverless Functions 동시성 관리

| 기능 | 동시성 제한 방식 | 이유 |
|------|-----------------|------|
| AI 사주 분석 (비동기) | API 레벨 세마포어 (최대 10) | OpenAI API Rate Limit 보호 (TPM 제한) |
| AI 궁합 분석 (비동기) | API 레벨 세마포어 (최대 10) | OpenAI API Rate Limit 보호 |
| 결제 Webhook | Vercel 자동 관리 | 결제 처리 지연 방지 |
| 일일운세 리셋 (Cron) | Vercel Cron (단일 실행) | 매일 00:00 KST 단일 실행 |

### 6.4 가용성 (Availability) — NFR-007, NFR-008 대응

#### 가용성 목표

| 항목 | 목표 | 관리형 서비스 SLA |
|------|------|------------------|
| 전체 시스템 | 99.9% (월간) | - |
| Vercel | 99.99% | Vercel SLA |
| Neon PostgreSQL | 99.95% | Neon SLA |
| NextAuth.js | Vercel 가용성에 종속 | Vercel SLA |
| OpenAI API | 99.9% (목표) | OpenAI SLA (별도 확인) |

#### 장애 대응 설계

| 장애 시나리오 | 영향 | 대응 방안 |
|--------------|------|-----------|
| Vercel 장애 | 프론트엔드/API 접근 불가 | Vercel 글로벌 Edge 이중화로 자동 복구. 장기 장애 시 대체 배포 플랫폼 검토 |
| Neon PostgreSQL 장애 | 데이터 접근 불가 | Neon 자동 복구, 읽기 전용 엔드포인트 활용. RPO ~0 |
| OpenAI API 장애 | AI 분석 불가 | API Route 내 재시도 (최대 3회, 지수 백오프). 사용자에게 "분석 중" 상태 유지 |
| PG 장애 | 결제 불가 | 결제 불가 안내 메시지, 기존 츄르로 서비스 이용 가능 |
| NextAuth.js / OAuth 장애 | 로그인 불가 | 기존 JWT 세션이 유효한 사용자는 서비스 이용 가능 (세션 만료 전). 신규 로그인만 불가 |

#### 백업/복구 (RPO/RTO)

| 항목 | RPO | RTO | 방법 |
|------|-----|-----|------|
| Neon PostgreSQL 데이터 | ~0 (WAL 기반) | < 30분 | Neon Point-in-time Recovery (최대 7일), 자동 백업 |
| 스키마 정의 | 코드와 동일 | < 15분 | Drizzle ORM 스키마 + Git, drizzle-kit push로 재적용 |
| 환경 설정 | 코드와 동일 | < 15분 | Git 기반, Vercel CLI 재배포 |

#### 헬스체크 구성

| 대상 | 체크 방법 | 주기 | 알림 채널 |
|------|-----------|------|-----------|
| Next.js API | GET /api/health | 60초 (Vercel Monitoring) | Sentry, Slack |
| Neon PostgreSQL | Neon Dashboard + /api/health DB 체크 | 60초 | Sentry, Slack |
| OpenAI API 연동 | API Route 내 에러율 모니터링 | API 호출마다 | Sentry, Slack |

### 6.5 Rate Limiting 설계

| 대상 | 제한 | 단위 | 초과 시 응답 |
|------|------|------|-------------|
| 인증 API (/api/auth/*) | 10회 | 분/IP | 429 Too Many Requests |
| 멤버 생성 (/api/members) | 5회 | 분/사용자 | 429 + "잠시 후 다시 시도해주세요" |
| AI 분석 트리거 | 3회 | 분/사용자 | 429 + "분석 요청이 너무 많습니다" |
| 운세 조회 (/api/fortune/*) | 30회 | 분/사용자 | 429 |
| 결제 요청 (/api/payment/*) | 3회 | 분/사용자 | 429 + 이중 결제 방지 안내 |
| 기타 API | 60회 | 분/사용자 | 429 |

---

## 7. 통합 패턴

### 7.1 API Route 패턴

Next.js API Routes를 단일 API 게이트웨이로 활용한다.

#### API 라우팅 규칙

| 경로 패턴 | 모듈 | 인증 | Rate Limit |
|-----------|------|------|------------|
| `/api/auth/**` | AuthService | 불필요 (로그인/회원가입) | 10 req/min/IP |
| `/api/members/**` | MemberService | Bearer Token 필수 | 30 req/min |
| `/api/saju/**` | SajuService | Bearer Token 필수 | 30 req/min |
| `/api/gunghap/**` | GunghapService | Bearer Token 필수 | 30 req/min |
| `/api/fortune/**` | FortuneService | Bearer Token 필수 | 30 req/min |
| `/api/credits/**` | CreditService | Bearer Token 필수 | 30 req/min |
| `/api/payment/**` | PaymentService | Bearer Token 필수 | 3 req/min |
| `/api/admin/**` | AdminService | Bearer Token + Admin Role | 60 req/min |
| `/api/health` | HealthCheck | 불필요 | 제한 없음 |

#### 공통 응답 형식

성공 응답:
```json
{
  "success": true,
  "data": { ... },
  "meta": { "timestamp": "2026-03-14T09:00:00+09:00" }
}
```

에러 응답 (BP-ERROR-003 기준):
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_CREDIT",
    "message": "츄르가 부족합니다. 충전 후 이용해주세요.",
    "httpStatus": 402
  }
}
```

### 7.2 비동기 처리 및 스케줄 패턴

| 처리 방식 | 함수/엔드포인트 | 트리거 | 동작 | 재시도 |
|-----------|----------------|--------|------|--------|
| API Route 비동기 (waitUntil) | POST /api/members | 멤버 생성 요청 | 응답 반환 후 사주 AI 분석 시작 | 최대 3회 (지수 백오프) |
| API Route 비동기 (waitUntil) | POST /api/gunghap | 궁합 생성 요청 | 응답 반환 후 궁합 AI 분석 시작 | 최대 3회 (지수 백오프) |
| API Route Webhook | POST /api/payments/webhook | PG사 결제 완료 콜백 | 결제 확인 + 포인트 충전 (PostgreSQL 트랜잭션) | 멱등성 보장 |
| Vercel Cron Job | GET /api/cron/reset-fortune | 매일 00:00 KST | 일일운세 데이터 리셋 | 실패 시 1회 재시도 |

### 7.3 PostgreSQL 데이터 모델 개요

```mermaid
erDiagram
    users {
        serial id PK "자동 증가"
        varchar email UK "이메일"
        varchar name "사용자 이름"
        varchar image "프로필 이미지 URL"
        varchar role "USER / ADMIN"
        int credit "츄르 잔액"
        int credit_nyang "냥 잔액"
        timestamp created_at
        timestamp last_login_at
    }

    accounts {
        serial id PK
        int user_id FK "users.id"
        varchar provider "kakao / naver / google"
        varchar provider_account_id "OAuth 계정 ID"
        varchar access_token
        varchar refresh_token
        timestamp expires_at
    }

    members {
        serial id PK
        int user_id FK "users.id"
        varchar name "멤버 이름"
        varchar relation "관계 (본인/배우자/...)"
        varchar gender "M / F"
        date birth_date "생년월일"
        time birth_time "태어난 시간 (nullable)"
        varchar calendar_type "solar / lunar"
        boolean is_leap_month "윤달 여부"
        boolean use_yajasi "야자시 적용 여부"
        varchar pipeline_status "ready/computing/completed/error"
        boolean is_paid "결제 여부"
        timestamp created_at
    }

    saju_results {
        serial id PK
        int member_id FK UK
        int user_id FK
        jsonb saju_data "사주팔자 분석 결과"
        text summary "요약"
        timestamp analyzed_at
    }

    gunghaps {
        serial id PK
        int user_id FK
        int member1_id FK
        int member2_id FK
        varchar pipeline_status "ready/computing/completed/error"
        boolean is_paid
        timestamp created_at
    }

    gunghap_results {
        serial id PK
        int gunghap_id FK UK
        int user_id FK
        jsonb gunghap_data "궁합 분석 결과"
        text summary "요약"
        timestamp analyzed_at
    }

    fortunes {
        serial id PK
        int member_id FK
        int user_id FK
        varchar type "daily / new-year"
        varchar date_key "YYYY-MM-DD (일일) 또는 YYYY (신년)"
        varchar fortune_level "대길/반길/소흉/대흉"
        varchar fortune_title "생기/천의/복덕/..."
        jsonb fortune_data "운세 상세 데이터"
        boolean is_paid "상세 결제 여부"
        timestamp created_at
    }

    payments {
        serial id PK
        int user_id FK
        varchar product_id "패키지 상품 ID"
        varchar pg_transaction_id UK "PG 거래 ID"
        varchar status "pending/completed/failed/refunded"
        int amount "결제 금액 (원)"
        int credit_amount "츄르 수량"
        int bonus_credit "보너스 츄르"
        int nyang_amount "보너스 냥"
        timestamp paid_at
    }

    users ||--o{ accounts : "OAuth 계정"
    users ||--o{ members : "등록"
    users ||--o{ gunghaps : "생성"
    users ||--o{ payments : "결제"
    members ||--o| saju_results : "분석"
    members ||--o{ fortunes : "운세"
    gunghaps ||--o| gunghap_results : "분석"
    gunghaps }o--|| members : "member1"
    gunghaps }o--|| members : "member2"
```

### 7.4 외부 시스템 연동 요약

| 외부 시스템 | 프로토콜 | 인증 방식 | 호출 위치 | 에러 처리 |
|-------------|----------|-----------|-----------|-----------|
| 카카오 OAuth | HTTPS REST | OAuth 2.0 | NextAuth.js Provider | NextAuth.js 자동 처리, 로그인 페이지 복귀 |
| 네이버 OAuth | HTTPS REST | OAuth 2.0 | NextAuth.js Provider | NextAuth.js 자동 처리, 로그인 페이지 복귀 |
| Google OAuth | HTTPS REST | OAuth 2.0 | NextAuth.js Provider | NextAuth.js 자동 처리, 로그인 페이지 복귀 |
| OpenAI API | HTTPS REST | API Key (Bearer) | API Routes (비동기 waitUntil) | 재시도 3회 (지수 백오프), pipeline_status: error |
| 토스페이먼츠 | HTTPS REST | API Key + Secret | API Routes (요청 + Webhook) | 결제 상태 비동기 확인, 멱등성 키, PostgreSQL 트랜잭션 |
| Neon PostgreSQL | PostgreSQL Wire Protocol (WebSocket) | Connection String | API Routes (Drizzle ORM + @neondatabase/serverless) | Drizzle ORM 자동 재시도 |

---

## 부록

### A. 다이어그램 목록

| 다이어그램 | 섹션 | 용도 |
|-----------|------|------|
| 시스템 컨텍스트 다이어그램 | 2.3 | 외부 시스템 연동 전체 뷰 |
| 컨테이너 다이어그램 | 2.4 | 시스템 내부 구성 요소 (Vercel + Neon) |
| 컴포넌트 다이어그램 | 2.5 | API Routes 내부 모듈 구조 |
| AI 분석 파이프라인 시퀀스 | 2.6 | 비동기 AI 분석 흐름 |
| 배포 다이어그램 | 4.1 | Vercel + Neon + 외부 API 배포 구조 |
| CI/CD 파이프라인 | 4.3 | GitHub Actions + Vercel + Drizzle Kit 배포 흐름 |
| 인증/인가 아키텍처 | 6.2 | NextAuth.js 기반 인증 흐름 |
| PostgreSQL 데이터 모델 | 7.3 | 주요 테이블 간 관계 |

### B. 기술 스택 요약

| 계층 | 기술 |
|------|------|
| 프론트엔드 | Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui, Zustand, React Hook Form + Zod |
| 백엔드 | Next.js API Routes (Vercel Serverless Functions), Drizzle ORM, Node.js 20 LTS |
| 인증 | NextAuth.js (Auth.js v5) — 카카오/네이버/구글 OAuth |
| 데이터베이스 | Neon Serverless PostgreSQL + Drizzle ORM |
| AI | OpenAI API (GPT-4o, GPT-4o-mini) |
| 결제 | 토스페이먼츠 |
| 호스팅 | Vercel (프론트엔드 + API + Cron Jobs) |
| 모니터링 | Sentry (에러), Google Analytics 4 (분석), Vercel Logs (로그) |
| CI/CD | GitHub Actions, Vercel 자동 배포, Drizzle Kit (DB 마이그레이션) |

### C. 관련 문서 링크

| 문서 | 경로 |
|------|------|
| 비즈니스 정책서 | `00-기획/비즈니스정책서.md` |
| 요구사항 명세서 (SRS) | `01-요구사항분석/요구사항명세서-SRS.md` |
| 유스케이스 명세서 | `01-요구사항분석/유스케이스명세서.md` |
| 요구사항 추적 매트릭스 | `01-요구사항분석/요구사항추적매트릭스-RTM.md` |
| 데이터베이스 설계서 | `02-시스템설계/데이터베이스설계서.md` |
| API 설계서 | `02-시스템설계/API설계서.md` |
| 화면 설계서 | `02-시스템설계/화면설계서.md` |

### D. 승인

| 역할 | 이름 | 서명 | 날짜 |
|------|------|------|------|
| 기술 리드 | - | | - |
| PM | - | | - |
| 보안 담당 | - | | - |
