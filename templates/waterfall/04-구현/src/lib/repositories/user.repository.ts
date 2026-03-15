import { getAdminDb } from '@/lib/firebase/admin';
import type { User, AuthProvider } from '@/types';
import { WELCOME_BONUS_CREDIT } from '@/lib/constants/credit';

const COLLECTION = 'users';

/** 사용자 조회 */
export async function getUserById(uid: string): Promise<User | null> {
  const adminDb = await getAdminDb();
  const doc = await adminDb.collection(COLLECTION).doc(uid).get();
  if (!doc.exists) return null;
  return { uid: doc.id, ...doc.data() } as User;
}

/** 신규 사용자 생성 (가입 보너스 1츄르) */
export async function createUser(data: {
  uid: string;
  email: string | null;
  displayName: string | null;
  provider: AuthProvider;
}): Promise<User> {
  const now = new Date();
  const userData = {
    email: data.email,
    displayName: data.displayName,
    provider: data.provider,
    role: 'USER' as const,
    credit: WELCOME_BONUS_CREDIT,
    creditNyang: 0,
    createdAt: now,
    lastLoginAt: now,
    updatedAt: now,
  };

  const adminDb = await getAdminDb();
  await adminDb.collection(COLLECTION).doc(data.uid).set(userData);

  return { uid: data.uid, ...userData };
}

/** 마지막 로그인 시간 갱신 */
export async function updateLastLogin(uid: string): Promise<void> {
  const adminDb = await getAdminDb();
  await adminDb.collection(COLLECTION).doc(uid).update({
    lastLoginAt: new Date(),
    updatedAt: new Date(),
  });
}

/** 크레딧 잔액 조회 */
export async function getCreditBalance(uid: string): Promise<{ credit: number; creditNyang: number }> {
  const adminDb = await getAdminDb();
  const doc = await adminDb.collection(COLLECTION).doc(uid).get();
  if (!doc.exists) throw new Error('사용자를 찾을 수 없습니다.');
  const data = doc.data()!;
  return { credit: data.credit ?? 0, creditNyang: data.credit_nyang ?? data.creditNyang ?? 0 };
}
