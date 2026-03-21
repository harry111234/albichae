# 사주아이 (saju-kid.com) 사이트 기능 분석 문서

## 1. 사이트 개요

- **서비스명**: 사주아이
- **URL**: https://saju-kid.com
- **기술 스택**: Next.js (React SPA), Firebase (Auth + Firestore), Tailwind CSS, Lottie 애니메이션
- **가격**: 990원 (1츄르) 기반 소액 결제 모델
- **운영사**: MindWise AI LLC (미국) / 사주아이 (한국 사업자)

---

## 2. 페이지 구조 (라우팅)

| 경로 | 설명 |
|------|------|
| `/` | 메인 랜딩 페이지 |
| `/auth/login` | 로그인/회원가입 |
| `/auth/login/email` | 이메일 로그인 |
| `/welcome-page` | 가입 환영 페이지 |
| `/service/saju` | 사주 목록 |
| `/service/saju/add-new-member` | 새 멤버 추가 (사주 정보 입력) |
| `/service/saju/[memberId]` | 사주 결과 상세 |
| `/service/saju/pay?memberId=[id]` | 사주 결제 |
| `/service/goonghap` | 궁합 목록 |
| `/service/goonghap/add-new-goonghap` | 새 궁합 추가 |
| `/service/goonghap/[goonghapId]` | 궁합 결과 상세 |
| `/service/goonghap/pay?goonghapId=[id]` | 궁합 결제 |
| `/service/fortune` | 운세 메인 (일일운세 + 신년운세) |
| `/service/fortune/[memberId]/daily-report/[dateKey]` | 일일운세 상세 |
| `/service/fortune/[memberId]/daily-report/pay?dateKey=[key]` | 일일운세 결제 |
| `/service/fortune/[memberId]/new-year-report/2026` | 2026 신년운세 |
| `/service/fortune/[memberId]/new-year-report/2026/add-new-year-report` | 신년운세 생성 |
| `/payment` | 츄르 구매 (가격표) |
| `/payment/checkout?productId=[id]` | 결제 진행 |
| `/my-page` | 마이페이지 |
| `/my-page/gifts` | 선물 관리 |
| `/my-page/inquiry` | 문의하기 |
| `/info/about` | 회사소개 |
| `/info/terms` | 이용약관 |
| `/info/privacy` | 개인정보 처리방침 |
| `/share` | 공유 페이지 |
| `/admin` | 관리자 페이지 |

---

## 3. 인증 시스템

### 3.1 소셜 로그인
- **카카오 로그인**: OAuth 2.0 (client_id: `ced1b1bad22f5872dfa1c2146a16cf03`, redirect: `/api/auth/kakao-redirect`)
- **네이버 로그인**: `/api/auth/naver-login` 경유
- **Google 로그인**: Firebase Anonymous Auth Provider 사용
- **이메일 로그인**: `/auth/login/email` 별도 페이지

### 3.2 Firebase 설정
```
프로젝트: saju-ai-mvp
authDomain: saju-ai-mvp.firebaseapp.com
projectId: saju-ai-mvp
measurementId: G-5LVHWNNH9X
```

### 3.3 인증 흐름
1. 비로그인 → 서비스 접근 시 `/auth/login`으로 리다이렉트
2. 로그인 완료 → `/welcome-page` (최초) 또는 원래 페이지로 리다이렉트
3. 인증 토큰은 API 호출 시 `Authorization: Bearer {idToken}` 헤더로 전달

---

## 4. 핵심 서비스

### 4.1 사주 서비스 (`/service/saju`)

#### 멤버 추가 폼 필드 (`/service/saju/add-new-member`)

| 필드 | 타입 | 옵션/규칙 |
|------|------|-----------|
| **이름** | text | 필수, trim 처리 |
| **관계** | select | `본인`, `배우자`, `연인`, `부모`, `자녀`, `친구`, `직접 입력` |
| **성별** | radio | `M` (남), `F` (여) - 기본값: F |
| **양력/음력** | radio | `solar` (양력, 기본값), `lunar` (음력) |
| **윤달 여부** | checkbox | 음력 선택 시에만 표시 |
| **생년월일** | date | `YYYY-MM-DD` 형식, 범위: 1900-01-01 ~ 2100-09-23 |
| **시간 알고 있는지** | toggle | true/false |
| **태어난 시간** | select/time | 12지지 시간대 또는 정확한 시간 입력 |
| **야자시 적용** | radio | 자시(23:00~01:00) 해당 시에만 표시. 적용=당일, 미적용=다음날 |

#### 12지지 시간 목록
| ID | 이름 | 시간 범위 | 표시 시간 |
|----|------|-----------|-----------|
| 0 | 자시 | 23:00~01:00 | 자정, 밤 12시 |
| 1 | 축시 | 01:00~03:00 | 새벽 2시 |
| 2 | 인시 | 03:00~05:00 | 새벽 4시 |
| 3 | 묘시 | 05:00~07:00 | 아침 6시 |
| 4 | 진시 | 07:00~09:00 | 아침 8시 |
| 5 | 사시 | 09:00~11:00 | 오전 10시 |
| 6 | 오시 | 11:00~13:00 | 낮 12시 |
| 7 | 미시 | 13:00~15:00 | 오후 2시 |
| 8 | 신시 | 15:00~17:00 | 오후 4시 |
| 9 | 유시 | 17:00~19:00 | 저녁 6시 |
| 10 | 술시 | 19:00~21:00 | 저녁 8시 |
| 11 | 해시 | 21:00~23:00 | 밤 10시 |

#### API
```
POST /api/members  - 멤버 생성
GET  /api/members  - 멤버 목록 조회
DELETE /api/members/{memberId} - 멤버 삭제
```

#### 요청 페이로드 (POST /api/members)
```json
{
  "firstInfo": {
    "name": "홍길동",
    "relation": "본인",
    "birthDate": "1990-05-15",
    "birthTime": "14:00",       // 시간 모르면 null
    "calendarType": "solar",    // "solar" | "lunar"
    "isLeapMonth": false,       // 음력일 때만 의미
    "gender": "M",              // "M" | "F"
    "useYajasi": false          // 야자시 적용 여부 (선택)
  }
}
```

#### 사주 분석 파이프라인 상태
- `ready` → `computing` → `completed` / `error`
- 서버(AI)에서 비동기로 사주팔자 분석 실행
- 결과 완료 시 상세 페이지 열람 가능 (1츄르 결제 필요)

#### 사주 목록 UI
- 멤버 카드: 이름 + 관계 + 생년월일 + 성별 표시
- 상태 뱃지: 준비(체크) / 분석중(로더) / 완료(체크) / 오류(경고)
- 미결제 시 "1츄르" 텍스트 표시
- 삭제 확인 다이얼로그: "정말로 삭제하시겠어요?" + "운세 기록도 모두 삭제됩니다."

---

### 4.2 궁합 서비스 (`/service/goonghap`)

#### 흐름
1. 두 멤버 선택 (기존 사주 멤버에서)
2. 궁합 생성 (서버에서 AI 분석)
3. 결과 조회 (1츄르 결제 필요)

#### API
```
GET    /api/goonghaps              - 궁합 목록 조회
DELETE /api/goonghaps/{goonghapId} - 궁합 삭제
```

#### 궁합 데이터 구조
```json
{
  "goonghapId": "xxx",
  "member1_firstInfo": { "name": "..." },
  "member2_firstInfo": { "name": "..." },
  "relation": "연인",
  "isPaid": false,
  "pipeline": { "status": "completed" }
}
```

#### 궁합 목록 UI
- 카드: `이름1 ♥ 이름2` + 관계
- 미결제: "1츄르" 표시, 클릭 시 결제 페이지로 이동
- 결제 완료: 결과 상세 페이지로 이동

---

### 4.3 운세 서비스 (`/service/fortune`)

#### 4.3.1 일일운세 (무료/유료)

**흐름:**
1. 멤버 선택 (드롭다운)
2. 오늘의 운세 자동 표시

**API:**
```
POST /api/fortune/daily-senggibokduck
     body: { memberId, today }
```

**생기복덕 운세 체계 (8단계):**

| 유형 | 등급 | 의미 |
|------|------|------|
| 생기 | 대길 | 새롭게 도전하기 좋은 날 |
| 천의 | 대길 | 하늘의 귀인이 돕는 날 |
| 복덕 | 대길 | 복과 덕이 가득한 날 |
| 유혼 | 반길 | 작은 흔들림이 있을 수 있음 |
| 절체 | 반길 | 사소한 다툼이 생길 수 있는 날 |
| 귀혼 | 소흉 | 마음이 복잡할 수 있는 날 |
| 화해 | 대흉 | 예상치 못한 구설수 주의 |
| 절명 | 대흉 | 안정을 택하는 게 좋은 날 |

**운세 결과 표시:**
- fortuneLevel (등급)
- fortuneTitle (제목)
- 운세 메시지 텍스트

#### 4.3.2 신년운세 (유료)

**API:**
```
GET /api/fortune/{memberId}/new-year-report/2026/is-paid  - 결제 확인
```

**경로:**
- 신년운세 보기: `/service/fortune/{memberId}/new-year-report/2026`
- 신년운세 생성: `/service/fortune/{memberId}/new-year-report/2026/add-new-year-report`

#### 운세 기록
- 전체 운세 기록 보기 기능 존재
- 일일운세 상세: `/service/fortune/{memberId}/daily-report/{dateKey}`

---

## 5. 결제 시스템

### 5.1 재화 (포인트) 시스템

| 재화 | 용도 | 설명 |
|------|------|------|
| **츄르** | 유료 서비스 이용 | 사주 1건 = 1츄르, 궁합 1건 = 1츄르 |
| **냥** | 보너스 포인트 | 3냥 → 1츄르로 환전 가능 |

### 5.2 츄르 가격표 (`/payment`)

- 상품 목록: 이름(name), 츄르 수량(amount), 보너스(bonus), 냥 보너스(nyang), 가격(price)
- "BEST" 태그가 붙은 추천 상품 표시
- 가입 시 1츄르 무료 제공

### 5.3 결제 흐름
1. `/payment` → 상품 선택
2. `/payment/checkout?productId={id}&returnUrl={url}` → PG 결제 진행
3. 결제 완료 → 츄르 충전

### 5.4 서비스별 결제
- 사주: `/service/saju/pay?memberId={id}` → 1츄르 차감 → 결과 열람
- 궁합: `/service/goonghap/pay?goonghapId={id}` → 1츄르 차감 → 결과 열람
- 일일운세: `/service/fortune/{memberId}/daily-report/pay?dateKey={key}`
- 결제 여부는 `isPaid` 플래그로 관리

### 5.5 냥→츄르 환전
```
POST /api/credits/nyang/exchange
```
- 3냥 이상부터 환전 가능
- 3냥 = 1츄르

---

## 6. API 엔드포인트 정리

| Method | 경로 | 설명 |
|--------|------|------|
| POST | `/api/members` | 멤버 생성 |
| GET | `/api/members` | 멤버 목록 |
| DELETE | `/api/members/{id}` | 멤버 삭제 |
| GET | `/api/goonghaps` | 궁합 목록 |
| DELETE | `/api/goonghaps/{id}` | 궁합 삭제 |
| POST | `/api/fortune/daily-senggibokduck` | 일일운세 생성 |
| GET | `/api/fortune/{id}/new-year-report/2026/is-paid` | 신년운세 결제 확인 |
| POST | `/api/credits/nyang/exchange` | 냥→츄르 환전 |
| GET | `/api/auth/kakao-redirect` | 카카오 OAuth 콜백 |
| GET | `/api/auth/naver-login` | 네이버 로그인 |

---

## 7. Firestore 데이터 구조

```
users/{uid}
  ├── credit: number         (츄르 잔액)
  ├── credit_nyang: number   (냥 잔액)
  └── inquiries/             (문의 내역)
```

---

## 8. UI/UX 특징

### 8.1 디자인
- 모바일 퍼스트 (max-width: 384px 기준)
- 고양이 캐릭터 테마 ("츄르", "냥" 등 고양이 관련 용어)
- Lottie 애니메이션 활용
- Tailwind CSS 기반

### 8.2 네비게이션
- **상단**: 로고 + 소셜 링크 (인스타, X)
- **하단 탭 3개**:
  - 사주 (`/service/saju`) - "용하다고 소문난 사주"
  - 궁합 (`/service/goonghap`) - "우리 궁합은 몇점?"
  - 운세 (`/service/fortune`) - "2026 신년운세" (반짝이 애니메이션)

### 8.3 공통 UI 패턴
- 스켈레톤 로딩 UI
- 삭제 확인 다이얼로그 (취소/삭제하기 버튼)
- 상태 뱃지 (분석중/완료/오류)
- FAB(플로팅 액션 버튼) - 새 항목 추가

---

## 9. 핵심 비즈니스 로직 요약

### 사주 분석 흐름
```
[사용자] → 멤버 정보 입력 (이름, 생년월일, 시간, 성별, 양력/음력)
    ↓
[서버] → POST /api/members (멤버 생성)
    ↓
[서버] → AI 사주팔자 분석 (비동기 파이프라인: ready→computing→completed)
    ↓
[사용자] → 1츄르 결제
    ↓
[사용자] → 사주 결과 열람
```

### 궁합 분석 흐름
```
[사용자] → 기존 멤버 2명 선택
    ↓
[서버] → 궁합 생성 (AI 분석)
    ↓
[사용자] → 1츄르 결제
    ↓
[사용자] → 궁합 결과 열람
```

### 운세 흐름
```
[사용자] → 멤버 선택
    ↓
[서버] → POST /api/fortune/daily-senggibokduck (일일운세 생성)
    ↓
[사용자] → 무료 운세 결과 확인 (생기복덕 8단계)
    ↓ (유료)
[사용자] → 상세 운세 / 신년운세 결제 후 열람
```

---

## 10. 복제 시 구현해야 할 핵심 기능 체크리스트

- [ ] Firebase Auth 연동 (카카오/네이버/구글/이메일)
- [ ] 멤버 CRUD (이름, 생년월일, 시간, 성별, 양력/음력, 야자시)
- [ ] 사주팔자 분석 AI 파이프라인 (비동기 처리)
- [ ] 궁합 분석 (두 멤버 매칭)
- [ ] 일일운세 - 생기복덕 체계 (8단계: 생기/천의/복덕/유혼/절체/귀혼/화해/절명)
- [ ] 신년운세 분석
- [ ] 포인트 시스템 (츄르 + 냥, 환전 로직)
- [ ] 결제 연동 (PG사)
- [ ] 양력↔음력 변환 (lunisolar 라이브러리)
- [ ] 12지지 시간 체계 (자시~해시)
- [ ] 야자시 판별 로직
- [ ] 마이페이지 / 문의하기
- [ ] 반응형 모바일 UI
