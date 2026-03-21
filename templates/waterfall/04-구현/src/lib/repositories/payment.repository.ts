import { db } from '@/lib/db';
import { payments, creditPackages } from '@/lib/db/schema';
import { eq, asc } from 'drizzle-orm';
import type { Payment, CreditPackage } from '@/types';

/** 츄르 패키지 목록 조회 */
export async function listPackages(): Promise<CreditPackage[]> {
  const rows = await db
    .select()
    .from(creditPackages)
    .where(eq(creditPackages.isActive, true))
    .orderBy(asc(creditPackages.sortOrder));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    churr: row.churr,
    bonus: row.bonus,
    nyang: row.nyang,
    price: row.price,
    isBest: row.isBest,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
  }));
}

/** 패키지 단건 조회 */
export async function getPackageById(packageId: string): Promise<CreditPackage | null> {
  const rows = await db
    .select()
    .from(creditPackages)
    .where(eq(creditPackages.id, packageId));

  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    id: row.id,
    name: row.name,
    churr: row.churr,
    bonus: row.bonus,
    nyang: row.nyang,
    price: row.price,
    isBest: row.isBest,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
  };
}

/** 결제 기록 생성 */
export async function createPayment(data: Omit<Payment, 'id'>): Promise<Payment> {
  const rows = await db
    .insert(payments)
    .values({
      userId: data.userId,
      packageId: data.packageId,
      packageName: data.packageName,
      churrAmount: data.churrAmount,
      bonusChurr: data.bonusChurr,
      nyangAmount: data.nyangAmount,
      price: data.price,
      status: data.status,
      pgTransactionId: data.pgTransactionId,
      pgProvider: data.pgProvider,
      createdAt: data.createdAt,
      completedAt: data.completedAt,
    })
    .returning();

  const row = rows[0];
  return {
    id: row.id,
    userId: row.userId,
    packageId: row.packageId ?? '',
    packageName: row.packageName ?? '',
    amount: row.churrAmount + row.bonusChurr,
    churrAmount: row.churrAmount,
    bonusChurr: row.bonusChurr,
    nyangAmount: row.nyangAmount,
    price: row.price,
    status: row.status as Payment['status'],
    pgTransactionId: row.pgTransactionId,
    pgProvider: row.pgProvider,
    createdAt: row.createdAt,
    completedAt: row.completedAt,
    refundedAt: null,
    refundableUntil: null,
  };
}

/** 결제 상태 업데이트 */
export async function updatePaymentStatus(
  paymentId: string,
  status: Payment['status'],
  pgTransactionId?: string,
): Promise<void> {
  const updates: Partial<typeof payments.$inferInsert> = { status };

  if (status === 'completed') {
    updates.completedAt = new Date();
    if (pgTransactionId) updates.pgTransactionId = pgTransactionId;
  }

  await db
    .update(payments)
    .set(updates)
    .where(eq(payments.id, paymentId));
}

/** 결제 내역 조회 */
export async function getPaymentById(paymentId: string): Promise<Payment | null> {
  const rows = await db
    .select()
    .from(payments)
    .where(eq(payments.id, paymentId));

  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    id: row.id,
    userId: row.userId,
    packageId: row.packageId ?? '',
    packageName: row.packageName ?? '',
    amount: row.churrAmount + row.bonusChurr,
    churrAmount: row.churrAmount,
    bonusChurr: row.bonusChurr,
    nyangAmount: row.nyangAmount,
    price: row.price,
    status: row.status as Payment['status'],
    pgTransactionId: row.pgTransactionId,
    pgProvider: row.pgProvider,
    createdAt: row.createdAt,
    completedAt: row.completedAt,
    refundedAt: null,
    refundableUntil: null,
  };
}
