import { getAdminDb } from '@/lib/firebase/admin';
import type { Payment, CreditPackage } from '@/types';

/** 츄르 패키지 목록 조회 */
export async function listPackages(): Promise<CreditPackage[]> {
  const adminDb = await getAdminDb();
  const snapshot = await adminDb
    .collection('creditPackages')
    .where('isActive', '==', true)
    .orderBy('sortOrder', 'asc')
    .get();

  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })) as CreditPackage[];
}

/** 패키지 단건 조회 */
export async function getPackageById(packageId: string): Promise<CreditPackage | null> {
  const adminDb = await getAdminDb();
  const doc = await adminDb.collection('creditPackages').doc(packageId).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() } as CreditPackage;
}

/** 결제 기록 생성 */
export async function createPayment(data: Omit<Payment, 'id'>): Promise<Payment> {
  const adminDb = await getAdminDb();
  const docRef = await adminDb.collection('payments').add(data);
  return { id: docRef.id, ...data };
}

/** 결제 상태 업데이트 */
export async function updatePaymentStatus(
  paymentId: string,
  status: Payment['status'],
  pgTransactionId?: string,
): Promise<void> {
  const updates: Record<string, unknown> = { status };

  if (status === 'completed') {
    updates.completedAt = new Date();
    if (pgTransactionId) updates.pgTransactionId = pgTransactionId;
  }
  if (status === 'refunded') {
    updates.refundedAt = new Date();
  }

  const adminDb = await getAdminDb();
  await adminDb.collection('payments').doc(paymentId).update(updates);
}

/** 결제 내역 조회 */
export async function getPaymentById(paymentId: string): Promise<Payment | null> {
  const adminDb = await getAdminDb();
  const doc = await adminDb.collection('payments').doc(paymentId).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() } as Payment;
}
