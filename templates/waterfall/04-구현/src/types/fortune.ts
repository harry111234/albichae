/** 운세 등급 */
export type FortuneLevel = '대길' | '반길' | '소흉' | '대흉';

/** 생기복덕 8단계 */
export type FortuneName =
  | '생기'
  | '천의'
  | '복덕'
  | '유혼'
  | '절체'
  | '귀혼'
  | '화해'
  | '절명';

/** 운세 유형 정보 */
export interface FortuneType {
  step: number;
  name: FortuneName;
  level: FortuneLevel;
  message: string;
}

/** 일일운세 결과 (Firestore: users/{uid}/members/{memberId}/fortune/{dateKey}) */
export interface FortuneResult {
  dateKey: string; // YYYY-MM-DD
  memberId: string;
  memberName: string;
  fortuneLevel: FortuneLevel;
  fortuneTitle: FortuneName;
  message: string;
  isPaidDetail: boolean;
  detailResult: FortuneDetailResult | null;
  paidDetailAt: Date | null;
  createdAt: Date;
}

/** 운세 상세 결과 (유료) */
export interface FortuneDetailResult {
  overallLuck: string;
  moneyLuck: string;
  loveLuck: string;
  healthLuck: string;
  advice: string;
}

/** 신년운세 (Firestore: users/{uid}/members/{memberId}/newYearReport/{year}) */
export interface NewYearReport {
  year: number;
  memberId: string;
  pipeline: import('./saju').Pipeline;
  isPaid: boolean;
  paidAt: Date | null;
  result: NewYearAnalysis | null;
  createdAt: Date;
  updatedAt: Date;
}

/** AI 신년운세 분석 */
export interface NewYearAnalysis {
  yearOverview: string;
  monthlyFortunes: Array<{
    month: number;
    fortune: FortuneLevel;
    description: string;
  }>;
  career: string;
  finance: string;
  love: string;
  health: string;
  luckyColor: string;
  luckyNumber: number;
  advice: string;
}
