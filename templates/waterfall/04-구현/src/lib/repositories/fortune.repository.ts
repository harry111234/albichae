import { db } from '@/lib/db';
import { fortunes } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import type { FortuneResult, FortuneDetailResult } from '@/types';

/** 일일운세 조회 */
export async function getFortuneByDate(
  uid: string,
  memberId: string,
  dateKey: string,
): Promise<FortuneResult | null> {
  const rows = await db
    .select()
    .from(fortunes)
    .where(
      and(
        eq(fortunes.memberId, memberId),
        eq(fortunes.dateKey, dateKey),
        eq(fortunes.userId, uid),
      ),
    );

  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    dateKey: row.dateKey,
    memberId: row.memberId,
    memberName: row.memberName,
    fortuneLevel: row.fortuneLevel as FortuneResult['fortuneLevel'],
    fortuneTitle: row.fortuneTitle as FortuneResult['fortuneTitle'],
    message: row.message ?? '',
    isPaidDetail: row.isPaidDetail,
    detailResult: (row.detailResult as FortuneDetailResult) ?? null,
    paidDetailAt: row.paidDetailAt,
    createdAt: row.createdAt,
  };
}

/** 일일운세 저장 */
export async function saveFortuneResult(
  uid: string,
  memberId: string,
  fortune: Omit<FortuneResult, 'memberId'>,
): Promise<void> {
  await db.insert(fortunes).values({
    memberId,
    userId: uid,
    dateKey: fortune.dateKey,
    memberName: fortune.memberName,
    fortuneLevel: fortune.fortuneLevel,
    fortuneTitle: fortune.fortuneTitle,
    message: fortune.message,
    isPaidDetail: false,
    detailResult: null,
    paidDetailAt: null,
    createdAt: new Date(),
  });
}

/** 일일운세 상세 결제 완료 */
export async function markFortuneDetailPaid(
  uid: string,
  memberId: string,
  dateKey: string,
  detail: FortuneDetailResult,
): Promise<void> {
  await db
    .update(fortunes)
    .set({
      isPaidDetail: true,
      detailResult: detail,
      paidDetailAt: new Date(),
    })
    .where(
      and(
        eq(fortunes.memberId, memberId),
        eq(fortunes.dateKey, dateKey),
        eq(fortunes.userId, uid),
      ),
    );
}
