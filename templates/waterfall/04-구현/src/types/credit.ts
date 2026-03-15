/** 크레딧 거래 유형 */
export type CreditTransactionType =
  | 'charge'        // 결제로 충전
  | 'use'           // 콘텐츠 사용
  | 'exchange'      // 냥→츄르 환전
  | 'welcome_bonus' // 가입 보너스
  | 'refund';       // 환불

/** 크레딧 유형 */
export type CreditType = 'churr' | 'nyang';

/** 크레딧 잔액 */
export interface CreditBalance {
  credit: number;
  creditNyang: number;
}

/** 크레딧 거래 내역 (Firestore: users/{uid}/creditTransactions/{txId}) */
export interface CreditTransaction {
  id: string;
  userId: string;
  type: CreditTransactionType;
  creditType: CreditType;
  amount: number; // 양수: 충전, 음수: 차감
  balanceBefore: number;
  balanceAfter: number;
  reason: string;
  refDocPath: string | null;
  createdAt: Date;
}

/** 냥→츄르 환전 결과 */
export interface ExchangeResult {
  exchangedCredit: number;
  remainingNyang: number;
  creditBefore: number;
  creditAfter: number;
  nyangBefore: number;
  nyangAfter: number;
}
