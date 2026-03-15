import { getAdminDb } from '@/lib/firebase/admin';
import type { CreditTransaction, CreditTransactionType, CreditType } from '@/types';

/**
 * 크레딧 거래 내역 기록
 * users/{uid}/creditTransactions 서브컬렉션에 저장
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
  const txData = {
    userId: data.userId,
    type: data.type,
    creditType: data.creditType,
    amount: data.amount,
    balanceBefore: data.balanceBefore,
    balanceAfter: data.balanceAfter,
    reason: data.reason,
    refDocPath: data.refDocPath ?? null,
    createdAt: new Date(),
  };

  const adminDb = await getAdminDb();
  const docRef = await adminDb
    .collection('users')
    .doc(data.userId)
    .collection('creditTransactions')
    .add(txData);

  return { id: docRef.id, ...txData };
}

/** 거래 내역 목록 조회 */
export async function listTransactions(
  uid: string,
  limit = 50,
): Promise<CreditTransaction[]> {
  const adminDb = await getAdminDb();
  const snapshot = await adminDb
    .collection('users')
    .doc(uid)
    .collection('creditTransactions')
    .orderBy('createdAt', 'desc')
    .limit(limit)
    .get();

  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as CreditTransaction[];
}
