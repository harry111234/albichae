import * as paymentRepo from '@/lib/repositories/payment.repository';
import * as creditService from './credit.service';
import { NotFoundError, ValidationError } from '@/lib/utils/errors';
import type { CreditPackage, Payment, CheckoutResult, PGWebhookPayload } from '@/types';

/**
 * 활성 패키지 목록 조회
 */
export async function getPackages(): Promise<CreditPackage[]> {
  return paymentRepo.listPackages();
}

/**
 * 결제 체크아웃 생성
 */
export async function createCheckout(
  uid: string,
  packageId: string,
  returnUrl: string,
): Promise<CheckoutResult> {
  const pkg = await paymentRepo.getPackageById(packageId);
  if (!pkg) throw new NotFoundError('패키지');
  if (!pkg.isActive) throw new ValidationError('현재 구매할 수 없는 패키지입니다.');

  const orderId = `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const payment = await paymentRepo.createPayment({
    userId: uid,
    packageId: pkg.id,
    packageName: pkg.name,
    amount: pkg.price,
    churrAmount: pkg.churr,
    bonusChurr: pkg.bonus,
    nyangAmount: pkg.nyang,
    price: pkg.price,
    status: 'pending',
    pgTransactionId: null,
    pgProvider: 'toss',
    createdAt: new Date(),
    completedAt: null,
    refundedAt: null,
    refundableUntil: null,
  });

  // TODO: 실제 PG 연동 시 Toss Payments API 호출
  const checkoutUrl = `https://pay.toss.im/checkout?orderId=${orderId}&amount=${pkg.price}`;

  return {
    paymentId: payment.id,
    checkoutUrl,
    orderId,
  };
}

/**
 * PG 웹훅 처리 (결제 완료/실패)
 */
export async function handleWebhook(payload: PGWebhookPayload): Promise<void> {
  const payment = await paymentRepo.getPaymentById(payload.orderId);
  if (!payment) return;

  if (payload.status === 'DONE') {
    // 결제 성공
    await paymentRepo.updatePaymentStatus(payment.id, 'completed', payload.paymentKey);

    // 크레딧 충전 (츄르 + 보너스 + 냥)
    const totalChurr = payment.churrAmount + payment.bonusChurr;
    await creditService.chargeCredit(payment.userId, totalChurr, payment.nyangAmount);
  } else if (payload.status === 'FAILED' || payload.status === 'CANCELED') {
    await paymentRepo.updatePaymentStatus(payment.id, 'failed');
  }
}
