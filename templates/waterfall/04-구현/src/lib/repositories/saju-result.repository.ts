import { getAdminDb } from '@/lib/firebase/admin';
import type { SajuResult, Pipeline, SajuAnalysis } from '@/types';

async function sajuRef(uid: string, memberId: string) {
  const adminDb = await getAdminDb();
  return adminDb
    .collection('users').doc(uid)
    .collection('members').doc(memberId)
    .collection('sajuResult').doc('main');
}

/** 사주 결과 조회 */
export async function getSajuResult(uid: string, memberId: string): Promise<SajuResult | null> {
  const doc = await (await sajuRef(uid, memberId)).get();
  if (!doc.exists) return null;
  return { id: doc.id, memberId, userId: uid, ...doc.data() } as SajuResult;
}

/** 사주 결과 초기 생성 (pipeline: ready) */
export async function createSajuResult(uid: string, memberId: string): Promise<void> {
  const now = new Date();
  await (await sajuRef(uid, memberId)).set({
    pipeline: {
      status: 'ready',
      startedAt: null,
      completedAt: null,
      errorMessage: null,
      retryCount: 0,
    },
    isPaid: false,
    paidAt: null,
    result: null,
    createdAt: now,
    updatedAt: now,
  });
}

/** 파이프라인 상태 업데이트 */
export async function updatePipelineStatus(
  uid: string,
  memberId: string,
  status: Pipeline['status'],
  extra?: { errorMessage?: string; result?: SajuAnalysis },
): Promise<void> {
  const updates: Record<string, unknown> = {
    'pipeline.status': status,
    updatedAt: new Date(),
  };

  if (status === 'computing') {
    updates['pipeline.startedAt'] = new Date();
    updates['pipeline.errorMessage'] = null;
  }
  if (status === 'completed') {
    updates['pipeline.completedAt'] = new Date();
    if (extra?.result) updates.result = extra.result;
  }
  if (status === 'error') {
    updates['pipeline.errorMessage'] = extra?.errorMessage ?? '알 수 없는 오류가 발생했습니다.';
  }

  await (await sajuRef(uid, memberId)).update(updates);
}

/** 결제 완료 처리 (isPaid → true) */
export async function markAsPaid(uid: string, memberId: string): Promise<void> {
  await (await sajuRef(uid, memberId)).update({
    isPaid: true,
    paidAt: new Date(),
    updatedAt: new Date(),
  });
}
