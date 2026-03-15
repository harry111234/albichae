import type { PipelineStatus } from './saju';

/** 성별 */
export type Gender = 'M' | 'F';

/** 달력 유형 */
export type CalendarType = 'solar' | 'lunar';

/** 관계 유형 */
export type Relation = '본인' | '배우자' | '연인' | '부모' | '자녀' | '친구' | string;

/** 멤버 (Firestore: users/{uid}/members/{memberId}) */
export interface Member {
  id: string;
  userId: string;
  name: string;
  relation: Relation;
  gender: Gender;
  birthDate: string; // YYYY-MM-DD
  birthTime: string | null; // HH:MM or null
  calendarType: CalendarType;
  isLeapMonth: boolean;
  useYajasi: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** 멤버 생성 DTO */
export interface CreateMemberDTO {
  name: string;
  relation: Relation;
  gender: Gender;
  birthDate: string;
  birthTime: string | null;
  calendarType: CalendarType;
  isLeapMonth: boolean;
  useYajasi: boolean;
}

/** 멤버 목록 아이템 (파이프라인 상태 포함) */
export interface MemberWithStatus extends Member {
  pipelineStatus: PipelineStatus;
  isPaid: boolean;
}
