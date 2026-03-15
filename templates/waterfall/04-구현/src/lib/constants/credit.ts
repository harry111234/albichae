/** 콘텐츠별 가격 (BP-CONTENT-002) */
export const CONTENT_PRICES = {
  /** 사주 결과 열람: 1 츄르 */
  SAJU_RESULT: 1,
  /** 궁합 결과 열람: 1 츄르 */
  GUNGHAP_RESULT: 1,
  /** 일일운세 기본: 무료 */
  DAILY_FORTUNE_BASIC: 0,
  /** 일일운세 상세: 1 냥 */
  DAILY_FORTUNE_DETAIL: 1,
  /** 신년운세: 1 츄르 */
  NEW_YEAR_FORTUNE: 1,
} as const;

/** 냥→츄르 환전 비율 (BP-PAY-005) */
export const NYANG_EXCHANGE_RATE = 3; // 3냥 = 1츄르

/** 최소 환전 냥 수 */
export const MIN_EXCHANGE_NYANG = 3;

/** 츄르 유효기간 (구매일로부터) */
export const CHURR_EXPIRY_DAYS = 365;

/** 환불 가능 기간 (구매일로부터 7일) */
export const REFUND_WINDOW_DAYS = 7;

/** 가입 보너스 츄르 */
export const WELCOME_BONUS_CREDIT = 1;
