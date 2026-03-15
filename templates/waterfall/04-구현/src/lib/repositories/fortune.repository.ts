import { getAdminDb } from '@/lib/firebase/admin';
import type { FortuneResult, FortuneDetailResult } from '@/types';

async function fortuneRef(uid: string, memberId: string, dateKey: string) {
  const adminDb = await getAdminDb();
  return adminDb
    .collection('users').doc(uid)
    .collection('members').doc(memberId)
    .collection('fortune').doc(dateKey);
}

/** 일일운세 조회 */
export async function getFortuneByDate(
  uid: string,
  memberId: string,
  dateKey: string,
): Promise<FortuneResult | null> {
  const doc = await (await fortuneRef(uid, memberId, dateKey)).get();
  if (!doc.exists) return null;
  return { ...doc.data(), dateKey, memberId } as FortuneResult;
}

/** 일일운세 저장 */
export async function saveFortuneResult(
  uid: string,
  memberId: string,
  fortune: Omit<FortuneResult, 'memberId'>,
): Promise<void> {
  await (await fortuneRef(uid, memberId, fortune.dateKey)).set({
    fortuneLevel: fortune.fortuneLevel,
    fortuneTitle: fortune.fortuneTitle,
    message: fortune.message,
    memberName: fortune.memberName,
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
  await (await fortuneRef(uid, memberId, dateKey)).update({
    isPaidDetail: true,
    detailResult: detail,
    paidDetailAt: new Date(),
  });
}
