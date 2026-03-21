import { db } from '@/lib/db';
import { sajuResults } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import type { SajuResult, PipelineStatus, SajuAnalysis } from '@/types';

function toSajuResult(row: typeof sajuResults.$inferSelect): SajuResult {
  return {
    id: row.id,
    memberId: row.memberId,
    userId: row.userId,
    pipelineStatus: row.pipelineStatus as PipelineStatus,
    startedAt: row.startedAt,
    completedAt: row.completedAt,
    errorMessage: row.errorMessage,
    retryCount: row.retryCount,
    isPaid: row.isPaid,
    paidAt: row.paidAt,
    result: (row.result as SajuAnalysis) ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/** 사주 결과 조회 */
export async function getSajuResult(uid: string, memberId: string): Promise<SajuResult | null> {
  const rows = await db
    .select()
    .from(sajuResults)
    .where(and(eq(sajuResults.memberId, memberId), eq(sajuResults.userId, uid)));

  if (rows.length === 0) return null;
  return toSajuResult(rows[0]);
}

/** 사주 결과 초기 생성 (pipeline: ready) */
export async function createSajuResult(uid: string, memberId: string): Promise<void> {
  const now = new Date();
  await db.insert(sajuResults).values({
    memberId,
    userId: uid,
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
  });
}

/** 파이프라인 상태 업데이트 */
export async function updatePipelineStatus(
  uid: string,
  memberId: string,
  status: PipelineStatus,
  extra?: { errorMessage?: string; result?: SajuAnalysis; retryCount?: number },
): Promise<void> {
  const now = new Date();
  const updates: Partial<typeof sajuResults.$inferInsert> = {
    pipelineStatus: status,
    updatedAt: now,
  };

  if (extra?.retryCount !== undefined) {
    updates.retryCount = extra.retryCount;
  }
  if (status === 'computing') {
    updates.startedAt = now;
    updates.errorMessage = null;
  }
  if (status === 'completed') {
    updates.completedAt = now;
    if (extra?.result) updates.result = extra.result;
  }
  if (status === 'error') {
    updates.errorMessage = extra?.errorMessage ?? '알 수 없는 오류가 발생했습니다.';
  }

  await db
    .update(sajuResults)
    .set(updates)
    .where(and(eq(sajuResults.memberId, memberId), eq(sajuResults.userId, uid)));
}

/** 결제 완료 처리 (isPaid -> true) */
export async function markAsPaid(uid: string, memberId: string): Promise<void> {
  const now = new Date();
  await db
    .update(sajuResults)
    .set({ isPaid: true, paidAt: now, updatedAt: now })
    .where(and(eq(sajuResults.memberId, memberId), eq(sajuResults.userId, uid)));
}
