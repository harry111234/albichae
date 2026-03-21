import { db } from '@/lib/db';
import { members } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import type { Member, CreateMemberDTO } from '@/types';

/** 멤버 목록 조회 */
export async function listMembers(uid: string): Promise<Member[]> {
  const rows = await db
    .select()
    .from(members)
    .where(eq(members.userId, uid))
    .orderBy(desc(members.createdAt));

  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    name: row.name,
    relation: row.relation,
    gender: row.gender as Member['gender'],
    birthDate: row.birthDate,
    birthTime: row.birthTime,
    calendarType: row.calendarType as Member['calendarType'],
    isLeapMonth: row.isLeapMonth,
    useYajasi: row.useYajasi,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }));
}

/** 멤버 단건 조회 */
export async function getMemberById(uid: string, memberId: string): Promise<Member | null> {
  const rows = await db
    .select()
    .from(members)
    .where(and(eq(members.id, memberId), eq(members.userId, uid)));

  if (rows.length === 0) return null;
  const row = rows[0];
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    relation: row.relation,
    gender: row.gender as Member['gender'],
    birthDate: row.birthDate,
    birthTime: row.birthTime,
    calendarType: row.calendarType as Member['calendarType'],
    isLeapMonth: row.isLeapMonth,
    useYajasi: row.useYajasi,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/** 멤버 생성 */
export async function createMember(uid: string, dto: CreateMemberDTO): Promise<Member> {
  const now = new Date();
  const rows = await db
    .insert(members)
    .values({
      userId: uid,
      name: dto.name.trim(),
      relation: dto.relation || '본인',
      gender: dto.gender,
      birthDate: dto.birthDate,
      birthTime: dto.birthTime,
      calendarType: dto.calendarType,
      isLeapMonth: dto.calendarType === 'lunar' ? dto.isLeapMonth : false,
      useYajasi: dto.useYajasi ?? false,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  const row = rows[0];
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    relation: row.relation,
    gender: row.gender as Member['gender'],
    birthDate: row.birthDate,
    birthTime: row.birthTime,
    calendarType: row.calendarType as Member['calendarType'],
    isLeapMonth: row.isLeapMonth,
    useYajasi: row.useYajasi,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/** 멤버 삭제 (CASCADE가 sajuResults, fortunes, newYearReports, gunghap을 자동 삭제) */
export async function deleteMember(uid: string, memberId: string): Promise<void> {
  await db
    .delete(members)
    .where(and(eq(members.id, memberId), eq(members.userId, uid)));
}
