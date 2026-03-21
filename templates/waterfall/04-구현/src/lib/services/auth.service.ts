import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import type { User } from '@/types';

/**
 * 현재 사용자 정보 조회
 */
export async function getCurrentUser(uid: string): Promise<User | null> {
  const result = await db.select().from(users).where(eq(users.id, uid));
  if (!result[0]) return null;
  const row = result[0];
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
