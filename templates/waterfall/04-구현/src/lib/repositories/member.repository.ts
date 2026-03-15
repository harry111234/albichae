import { getAdminDb } from '@/lib/firebase/admin';
import type { Member, CreateMemberDTO } from '@/types';

async function membersRef(uid: string) {
  const adminDb = await getAdminDb();
  return adminDb.collection('users').doc(uid).collection('members');
}

/** 멤버 목록 조회 */
export async function listMembers(uid: string): Promise<Member[]> {
  const snapshot = await (await membersRef(uid)).orderBy('createdAt', 'desc').get();
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    userId: uid,
    ...doc.data(),
  })) as Member[];
}

/** 멤버 단건 조회 */
export async function getMemberById(uid: string, memberId: string): Promise<Member | null> {
  const doc = await (await membersRef(uid)).doc(memberId).get();
  if (!doc.exists) return null;
  return { id: doc.id, userId: uid, ...doc.data() } as Member;
}

/** 멤버 생성 */
export async function createMember(uid: string, dto: CreateMemberDTO): Promise<Member> {
  const now = new Date();
  const data = {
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
  };

  const docRef = await (await membersRef(uid)).add(data);

  return { id: docRef.id, userId: uid, ...data } as Member;
}

/** 멤버 삭제 (연쇄 삭제: sajuResult, fortune, newYearReport) */
export async function deleteMember(uid: string, memberId: string): Promise<void> {
  const adminDb = await getAdminDb();
  const memberRef = (await membersRef(uid)).doc(memberId);
  const batch = adminDb.batch();

  // 1. sajuResult/main 삭제
  const sajuDoc = await memberRef.collection('sajuResult').doc('main').get();
  if (sajuDoc.exists) batch.delete(sajuDoc.ref);

  // 2. fortune 서브컬렉션 삭제
  const fortunes = await memberRef.collection('fortune').get();
  fortunes.docs.forEach((doc) => batch.delete(doc.ref));

  // 3. newYearReport 서브컬렉션 삭제
  const reports = await memberRef.collection('newYearReport').get();
  reports.docs.forEach((doc) => batch.delete(doc.ref));

  // 4. 관련 gunghap 삭제
  const gunghap1 = await adminDb.collection('gunghap').where('member1Id', '==', memberId).get();
  gunghap1.docs.forEach((doc) => batch.delete(doc.ref));
  const gunghap2 = await adminDb.collection('gunghap').where('member2Id', '==', memberId).get();
  gunghap2.docs.forEach((doc) => batch.delete(doc.ref));

  // 5. 멤버 문서 삭제
  batch.delete(memberRef);

  await batch.commit();
}
