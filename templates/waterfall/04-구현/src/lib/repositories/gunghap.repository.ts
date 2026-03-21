import { db } from '@/lib/db';
import { gunghap } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';
import type { GunghapResult, GunghapAnalysis, PipelineStatus } from '@/types';

function toGunghapResult(row: typeof gunghap.$inferSelect): GunghapResult {
  return {
    id: row.id,
    userId: row.userId,
    member1Id: row.member1Id,
    member2Id: row.member2Id,
    member1Name: row.member1Name,
    member2Name: row.member2Name,
    pipelineStatus: row.pipelineStatus as PipelineStatus,
    startedAt: row.startedAt,
    completedAt: row.completedAt,
    errorMessage: row.errorMessage,
    retryCount: row.retryCount,
    isPaid: row.isPaid,
    paidAt: row.paidAt,
    result: (row.result as GunghapAnalysis) ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/** 궁합 목록 조회 (사용자별) */
export async function listGunghap(uid: string): Promise<GunghapResult[]> {
  const rows = await db
    .select()
    .from(gunghap)
    .where(eq(gunghap.userId, uid))
    .orderBy(desc(gunghap.createdAt));

  return rows.map(toGunghapResult);
}

/** 궁합 단건 조회 */
export async function getGunghapById(gunghapId: string): Promise<GunghapResult | null> {
  const rows = await db
    .select()
    .from(gunghap)
    .where(eq(gunghap.id, gunghapId));

  if (rows.length === 0) return null;
  return toGunghapResult(rows[0]);
}

/** 궁합 생성 */
export async function createGunghap(data: {
  userId: string;
  member1Id: string;
  member2Id: string;
  member1Name: string;
  member2Name: string;
}): Promise<GunghapResult> {
  const now = new Date();
  const rows = await db
    .insert(gunghap)
    .values({
      userId: data.userId,
      member1Id: data.member1Id,
      member2Id: data.member2Id,
      member1Name: data.member1Name,
      member2Name: data.member2Name,
      pipelineStatus: 'ready',
      startedAt: null,
      completedAt: null,
      errorMessage: null,
      retryCount: 0,
      isPaid: false,
      paidAt: null,
      result: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return toGunghapResult(rows[0]);
}

/** 궁합 파이프라인 상태 업데이트 */
export async function updateGunghapPipeline(
  gunghapId: string,
  status: PipelineStatus,
  extra?: { errorMessage?: string; result?: GunghapAnalysis },
): Promise<void> {
  const now = new Date();
  const updates: Partial<typeof gunghap.$inferInsert> = {
    pipelineStatus: status,
    updatedAt: now,
  };

  if (status === 'computing') {
    updates.startedAt = now;
    updates.errorMessage = null;
  }
  if (status === 'completed') {
    updates.completedAt = now;
    if (extra?.result) updates.result = extra.result;
  }
  if (status === 'error') {
    updates.errorMessage = extra?.errorMessage ?? '분석 중 오류가 발생했습니다.';
  }

  await db
    .update(gunghap)
    .set(updates)
    .where(eq(gunghap.id, gunghapId));
}

/** 궁합 결제 완료 */
export async function markGunghapAsPaid(gunghapId: string): Promise<void> {
  const now = new Date();
  await db
    .update(gunghap)
    .set({ isPaid: true, paidAt: now, updatedAt: now })
    .where(eq(gunghap.id, gunghapId));
}

/** 궁합 삭제 */
export async function deleteGunghap(gunghapId: string): Promise<void> {
  await db.delete(gunghap).where(eq(gunghap.id, gunghapId));
}
