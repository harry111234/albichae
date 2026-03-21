import { db } from '@/lib/db';
import { creditTransactions } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';
import type { CreditTransaction, CreditTransactionType, CreditType } from '@/types';

/**
 * 크레딧 거래 내역 기록
 */
export async function recordTransaction(data: {
  userId: string;
  type: CreditTransactionType;
  creditType: CreditType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  reason: string;
  refDocPath?: string;
}): Promise<CreditTransaction> {
  const rows = await db
    .insert(creditTransactions)
    .values({
      userId: data.userId,
      type: data.type,
      creditType: data.creditType,
      amount: data.amount,
      balanceBefore: data.balanceBefore,
      balanceAfter: data.balanceAfter,
      reason: data.reason,
      refDocId: data.refDocPath ?? null,
      createdAt: new Date(),
    })
    .returning();

  const row = rows[0];
  return {
    id: row.id,
    userId: row.userId,
    type: row.type as CreditTransactionType,
    creditType: row.creditType as CreditType,
    amount: row.amount,
    balanceBefore: row.balanceBefore,
    balanceAfter: row.balanceAfter,
    reason: row.reason,
    refDocPath: row.refDocId,
    createdAt: row.createdAt,
  };
}

/** 거래 내역 목록 조회 */
export async function listTransactions(
  uid: string,
  limit = 50,
): Promise<CreditTransaction[]> {
  const rows = await db
    .select()
    .from(creditTransactions)
    .where(eq(creditTransactions.userId, uid))
    .orderBy(desc(creditTransactions.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    type: row.type as CreditTransactionType,
    creditType: row.creditType as CreditType,
    amount: row.amount,
    balanceBefore: row.balanceBefore,
    balanceAfter: row.balanceAfter,
    reason: row.reason,
    refDocPath: row.refDocId,
    createdAt: row.createdAt,
  }));
}
