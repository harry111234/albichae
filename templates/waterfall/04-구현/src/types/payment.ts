/** 결제 상태 */
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';

/** 츄르 패키지 (Firestore: creditPackages/{packageId}) */
export interface CreditPackage {
  id: string;
  name: string;
  churr: number;
  bonus: number;
  nyang: number;
  price: number;
  isBest: boolean;
  isActive: boolean;
  sortOrder: number;
}

/** 결제 기록 (Firestore: payments/{paymentId}) */
export interface Payment {
  id: string;
  userId: string;
  packageId: string;
  packageName: string;
  amount: number;
  churrAmount: number;
  bonusChurr: number;
  nyangAmount: number;
  price: number;
  status: PaymentStatus;
  pgTransactionId: string | null;
  pgProvider: string;
  createdAt: Date;
  completedAt: Date | null;
  refundedAt: Date | null;
  refundableUntil: Date | null;
}

/** 결제 체크아웃 DTO */
export interface CheckoutDTO {
  packageId: string;
  returnUrl: string;
}

/** 결제 체크아웃 결과 */
export interface CheckoutResult {
  paymentId: string;
  checkoutUrl: string;
  orderId: string;
}

/** PG 웹훅 페이로드 */
export interface PGWebhookPayload {
  orderId: string;
  paymentKey: string;
  amount: number;
  status: 'DONE' | 'CANCELED' | 'FAILED';
}
