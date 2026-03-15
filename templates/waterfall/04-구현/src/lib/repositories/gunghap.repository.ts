import { getAdminDb } from '@/lib/firebase/admin';
import type { GunghapResult, GunghapAnalysis, Pipeline } from '@/types';

const COLLECTION = 'gunghap';

/** 궁합 목록 조회 (사용자별) */
export async function listGunghap(uid: string): Promise<GunghapResult[]> {
  const adminDb = await getAdminDb();
  const snapshot = await adminDb
    .collection(COLLECTION)
    .where('userId', '==', uid)
    .orderBy('createdAt', 'desc')
    .get();

  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as GunghapResult[];
}

/** 궁합 단건 조회 */
export async function getGunghapById(gunghapId: string): Promise<GunghapResult | null> {
  const adminDb = await getAdminDb();
  const doc = await adminDb.collection(COLLECTION).doc(gunghapId).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() } as GunghapResult;
}

/** 궁합 생성 */
export async function createGunghap(data: {
  userId: string;
  member1Id: string;
  member2Id: string;
  member1Name: string;
  member2Name: string;
  member1Path: string;
  member2Path: string;
}): Promise<GunghapResult> {
  const now = new Date();
  const docData = {
    ...data,
    pipeline: {
      status: 'ready' as const,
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
  };

  const adminDb = await getAdminDb();
  const docRef = await adminDb.collection(COLLECTION).add(docData);
  return { id: docRef.id, ...docData } as GunghapResult;
}

/** 궁합 파이프라인 상태 업데이트 */
export async function updateGunghapPipeline(
  gunghapId: string,
  status: Pipeline['status'],
  extra?: { errorMessage?: string; result?: GunghapAnalysis },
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
    updates['pipeline.errorMessage'] = extra?.errorMessage ?? '분석 중 오류가 발생했습니다.';
  }

  const adminDb = await getAdminDb();
  await adminDb.collection(COLLECTION).doc(gunghapId).update(updates);
}

/** 궁합 결제 완료 */
export async function markGunghapAsPaid(gunghapId: string): Promise<void> {
  const adminDb = await getAdminDb();
  await adminDb.collection(COLLECTION).doc(gunghapId).update({
    isPaid: true,
    paidAt: new Date(),
    updatedAt: new Date(),
  });
}

/** 궁합 삭제 */
export async function deleteGunghap(gunghapId: string): Promise<void> {
  const adminDb = await getAdminDb();
  await adminDb.collection(COLLECTION).doc(gunghapId).delete();
}
