import { db, dbPool } from '@/lib/db';
import { users, creditTransactions } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { InsufficientCreditError } from '@/lib/utils/errors';
import { NYANG_EXCHANGE_RATE, MIN_EXCHANGE_NYANG } from '@/lib/constants/credit';
import type { CreditBalance, ExchangeResult } from '@/types';

/**
 * 크레딧 잔액 조회
 */
export async function getBalance(uid: string): Promise<CreditBalance> {
  const [user] = await db.select({
    credit: users.credit,
    creditNyang: users.creditNyang,
  }).from(users).where(eq(users.id, uid));

  if (!user) throw new Error('사용자를 찾을 수 없습니다.');
  return { credit: user.credit, creditNyang: user.creditNyang };
}

/**
 * 츄르 차감 (SQL Transaction)
 */
export async function useCredit(uid: string, amount: number, reason: string): Promise<void> {
  await dbPool.transaction(async (tx) => {
    const [user] = await tx.select({
      credit: users.credit,
    }).from(users).where(eq(users.id, uid));

    if (!user) throw new Error('사용자를 찾을 수 없습니다.');

    const currentCredit = user.credit;
    if (currentCredit < amount) {
      throw new InsufficientCreditError('츄르');
    }

    const newCredit = currentCredit - amount;
    await tx.update(users).set({
      credit: newCredit,
      updatedAt: new Date(),
    }).where(eq(users.id, uid));

    await tx.insert(creditTransactions).values({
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
 * 냥 차감 (SQL Transaction)
 */
export async function useNyang(uid: string, amount: number, reason: string): Promise<void> {
  await dbPool.transaction(async (tx) => {
    const [user] = await tx.select({
      creditNyang: users.creditNyang,
    }).from(users).where(eq(users.id, uid));

    if (!user) throw new Error('사용자를 찾을 수 없습니다.');

    const currentNyang = user.creditNyang;
    if (currentNyang < amount) {
      throw new InsufficientCreditError('냥');
    }

    const newNyang = currentNyang - amount;
    await tx.update(users).set({
      creditNyang: newNyang,
      updatedAt: new Date(),
    }).where(eq(users.id, uid));

    await tx.insert(creditTransactions).values({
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
  await dbPool.transaction(async (tx) => {
    const [user] = await tx.select({
      credit: users.credit,
      creditNyang: users.creditNyang,
    }).from(users).where(eq(users.id, uid));

    if (!user) throw new Error('사용자를 찾을 수 없습니다.');

    const newCredit = user.credit + credit;
    const newNyang = user.creditNyang + nyang;

    await tx.update(users).set({
      credit: newCredit,
      creditNyang: newNyang,
      updatedAt: new Date(),
    }).where(eq(users.id, uid));

    if (credit > 0) {
      await tx.insert(creditTransactions).values({
        userId: uid,
        type: 'charge',
        creditType: 'churr',
        amount: credit,
        balanceBefore: user.credit,
        balanceAfter: newCredit,
        reason: '츄르 충전',
      });
    }

    if (nyang > 0) {
      await tx.insert(creditTransactions).values({
        userId: uid,
        type: 'charge',
        creditType: 'nyang',
        amount: nyang,
        balanceBefore: user.creditNyang,
        balanceAfter: newNyang,
        reason: '냥 보너스',
      });
    }
  });
}

/**
 * 냥 → 츄르 환전 (3냥 = 1츄르)
 */
export async function exchangeNyang(uid: string): Promise<ExchangeResult> {
  return dbPool.transaction(async (tx) => {
    const [user] = await tx.select({
      credit: users.credit,
      creditNyang: users.creditNyang,
    }).from(users).where(eq(users.id, uid));

    if (!user) throw new Error('사용자를 찾을 수 없습니다.');

    const currentNyang = user.creditNyang;
    const currentCredit = user.credit;

    if (currentNyang < MIN_EXCHANGE_NYANG) {
      throw new InsufficientCreditError(`냥 (${MIN_EXCHANGE_NYANG}냥 이상 필요)`);
    }

    const exchangeCount = Math.floor(currentNyang / NYANG_EXCHANGE_RATE);
    const remainingNyang = currentNyang % NYANG_EXCHANGE_RATE;
    const newCredit = currentCredit + exchangeCount;

    await tx.update(users).set({
      credit: newCredit,
      creditNyang: remainingNyang,
      updatedAt: new Date(),
    }).where(eq(users.id, uid));

    // 냥 차감 기록
    await tx.insert(creditTransactions).values({
      userId: uid,
      type: 'exchange',
      creditType: 'nyang',
      amount: -(currentNyang - remainingNyang),
      balanceBefore: currentNyang,
      balanceAfter: remainingNyang,
      reason: `${exchangeCount}츄르로 환전`,
    });

    // 츄르 충전 기록
    await tx.insert(creditTransactions).values({
      userId: uid,
      type: 'exchange',
      creditType: 'churr',
      amount: exchangeCount,
      balanceBefore: currentCredit,
      balanceAfter: newCredit,
      reason: `${currentNyang - remainingNyang}냥에서 환전`,
    });

    return {
      exchangedCredit: exchangeCount,
      remainingNyang,
      creditBefore: currentCredit,
      creditAfter: newCredit,
      nyangBefore: currentNyang,
      nyangAfter: remainingNyang,
    };
  });
}
