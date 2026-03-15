import { getAdminDb } from '@/lib/firebase/admin';
import * as creditTxRepo from '@/lib/repositories/credit-transaction.repository';
import { InsufficientCreditError } from '@/lib/utils/errors';
import { NYANG_EXCHANGE_RATE, MIN_EXCHANGE_NYANG } from '@/lib/constants/credit';
import type { CreditBalance, ExchangeResult } from '@/types';

/**
 * 크레딧 잔액 조회
 */
export async function getBalance(uid: string): Promise<CreditBalance> {
  const adminDb = await getAdminDb();
  const doc = await adminDb.collection('users').doc(uid).get();
  if (!doc.exists) throw new Error('사용자를 찾을 수 없습니다.');
  const data = doc.data()!;
  return { credit: data.credit ?? 0, creditNyang: data.creditNyang ?? 0 };
}

/**
 * 츄르 차감 (Firestore Transaction)
 */
export async function useCredit(uid: string, amount: number, reason: string): Promise<void> {
  const adminDb = await getAdminDb();
  const userRef = adminDb.collection('users').doc(uid);

  await adminDb.runTransaction(async (tx) => {
    const doc = await tx.get(userRef);
    if (!doc.exists) throw new Error('사용자를 찾을 수 없습니다.');

    const currentCredit = doc.data()!.credit ?? 0;
    if (currentCredit < amount) {
      throw new InsufficientCreditError('츄르');
    }

    const newCredit = currentCredit - amount;
    tx.update(userRef, { credit: newCredit, updatedAt: new Date() });

    // 거래 내역은 트랜잭션 후 기록
    await creditTxRepo.recordTransaction({
      userId: uid,
      type: 'use',
      creditType: 'churr',
      amount: -amount,
      balanceBefore: currentCredit,
      balanceAfter: newCredit,
      reason,
    });
  });
}

/**
 * 냥 차감 (Firestore Transaction)
 */
export async function useNyang(uid: string, amount: number, reason: string): Promise<void> {
  const adminDb = await getAdminDb();
  const userRef = adminDb.collection('users').doc(uid);

  await adminDb.runTransaction(async (tx) => {
    const doc = await tx.get(userRef);
    if (!doc.exists) throw new Error('사용자를 찾을 수 없습니다.');

    const currentNyang = doc.data()!.creditNyang ?? 0;
    if (currentNyang < amount) {
      throw new InsufficientCreditError('냥');
    }

    const newNyang = currentNyang - amount;
    tx.update(userRef, { creditNyang: newNyang, updatedAt: new Date() });

    await creditTxRepo.recordTransaction({
      userId: uid,
      type: 'use',
      creditType: 'nyang',
      amount: -amount,
      balanceBefore: currentNyang,
      balanceAfter: newNyang,
      reason,
    });
  });
}

/**
 * 크레딧 충전 (결제 완료 시)
 */
export async function chargeCredit(uid: string, credit: number, nyang: number): Promise<void> {
  const adminDb = await getAdminDb();
  const userRef = adminDb.collection('users').doc(uid);

  await adminDb.runTransaction(async (tx) => {
    const doc = await tx.get(userRef);
    if (!doc.exists) throw new Error('사용자를 찾을 수 없습니다.');

    const data = doc.data()!;
    const newCredit = (data.credit ?? 0) + credit;
    const newNyang = (data.creditNyang ?? 0) + nyang;

    tx.update(userRef, { credit: newCredit, creditNyang: newNyang, updatedAt: new Date() });
  });

  if (credit > 0) {
    const balance = await getBalance(uid);
    await creditTxRepo.recordTransaction({
      userId: uid,
      type: 'charge',
      creditType: 'churr',
      amount: credit,
      balanceBefore: balance.credit - credit,
      balanceAfter: balance.credit,
      reason: '츄르 충전',
    });
  }

  if (nyang > 0) {
    const balance = await getBalance(uid);
    await creditTxRepo.recordTransaction({
      userId: uid,
      type: 'charge',
      creditType: 'nyang',
      amount: nyang,
      balanceBefore: balance.creditNyang - nyang,
      balanceAfter: balance.creditNyang,
      reason: '냥 보너스',
    });
  }
}

/**
 * 냥 → 츄르 환전 (3냥 = 1츄르)
 */
export async function exchangeNyang(uid: string): Promise<ExchangeResult> {
  const adminDb = await getAdminDb();
  const userRef = adminDb.collection('users').doc(uid);

  return adminDb.runTransaction(async (tx) => {
    const doc = await tx.get(userRef);
    if (!doc.exists) throw new Error('사용자를 찾을 수 없습니다.');

    const data = doc.data()!;
    const currentNyang = data.creditNyang ?? 0;
    const currentCredit = data.credit ?? 0;

    if (currentNyang < MIN_EXCHANGE_NYANG) {
      throw new InsufficientCreditError(`냥 (${MIN_EXCHANGE_NYANG}냥 이상 필요)`);
    }

    const exchangeCount = Math.floor(currentNyang / NYANG_EXCHANGE_RATE);
    const remainingNyang = currentNyang % NYANG_EXCHANGE_RATE;
    const newCredit = currentCredit + exchangeCount;

    tx.update(userRef, {
      credit: newCredit,
      creditNyang: remainingNyang,
      updatedAt: new Date(),
    });

    // 거래 내역 기록 (트랜잭션 후)
    const result: ExchangeResult = {
      exchangedCredit: exchangeCount,
      remainingNyang,
      creditBefore: currentCredit,
      creditAfter: newCredit,
      nyangBefore: currentNyang,
      nyangAfter: remainingNyang,
    };

    await creditTxRepo.recordTransaction({
      userId: uid,
      type: 'exchange',
      creditType: 'nyang',
      amount: -(currentNyang - remainingNyang),
      balanceBefore: currentNyang,
      balanceAfter: remainingNyang,
      reason: `${exchangeCount}츄르로 환전`,
    });

    await creditTxRepo.recordTransaction({
      userId: uid,
      type: 'exchange',
      creditType: 'churr',
      amount: exchangeCount,
      balanceBefore: currentCredit,
      balanceAfter: newCredit,
      reason: `${currentNyang - remainingNyang}냥에서 환전`,
    });

    return result;
  });
}
