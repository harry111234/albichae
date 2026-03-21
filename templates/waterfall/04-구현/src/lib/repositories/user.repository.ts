import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import type { User } from '@/types';
import { WELCOME_BONUS_CREDIT } from '@/lib/constants/credit';

/** 사용자 조회 */
export async function getUserById(uid: string): Promise<User | null> {
  const rows = await db.select().from(users).where(eq(users.id, uid));
  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    provider: row.provider,
    role: row.role as User['role'],
    credit: row.credit,
    creditNyang: row.creditNyang,
    createdAt: row.createdAt,
    lastLoginAt: row.lastLoginAt ?? row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/** 신규 사용자 생성 (가입 보너스 1츄르) */
export async function createUser(data: {
  id: string;
  email: string | null;
  displayName: string | null;
  provider: string;
}): Promise<User> {
  const now = new Date();
  const rows = await db
    .insert(users)
    .values({
      id: data.id,
      email: data.email,
      displayName: data.displayName,
      provider: data.provider,
      role: 'USER',
      credit: WELCOME_BONUS_CREDIT,
      creditNyang: 0,
      createdAt: now,
      lastLoginAt: now,
      updatedAt: now,
    })
    .returning();

  const row = rows[0];
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    provider: row.provider,
    role: row.role as User['role'],
    credit: row.credit,
    creditNyang: row.creditNyang,
    createdAt: row.createdAt,
    lastLoginAt: row.lastLoginAt ?? row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/** 마지막 로그인 시간 갱신 */
export async function updateLastLogin(uid: string): Promise<void> {
  const now = new Date();
  await db
    .update(users)
    .set({ lastLoginAt: now, updatedAt: now })
    .where(eq(users.id, uid));
}

/** 크레딧 잔액 조회 */
export async function getCreditBalance(uid: string): Promise<{ credit: number; creditNyang: number }> {
  const rows = await db
    .select({ credit: users.credit, creditNyang: users.creditNyang })
    .from(users)
    .where(eq(users.id, uid));

  if (rows.length === 0) throw new Error('사용자를 찾을 수 없습니다.');
  return { credit: rows[0].credit, creditNyang: rows[0].creditNyang };
}
