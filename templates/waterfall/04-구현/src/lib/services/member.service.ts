import * as memberRepo from '@/lib/repositories/member.repository';
import * as sajuResultRepo from '@/lib/repositories/saju-result.repository';
import { validateSolarDate, validateTime } from '@/lib/date/converter';
import { ValidationError, NotFoundError } from '@/lib/utils/errors';
import type { Member, CreateMemberDTO, MemberWithStatus } from '@/types';

/**
 * 멤버 생성 + 사주 결과 초기화 (파이프라인 ready 상태)
 */
export async function createMember(uid: string, dto: CreateMemberDTO): Promise<Member> {
  // 입력 검증
  validateMemberInput(dto);

  // 멤버 생성
  const member = await memberRepo.createMember(uid, dto);

  // 사주 결과 초기 문서 생성 (pipeline: ready)
  await sajuResultRepo.createSajuResult(uid, member.id);

  return member;
}

/**
 * 멤버 목록 조회 (파이프라인 상태 포함)
 */
export async function listMembersWithStatus(uid: string): Promise<MemberWithStatus[]> {
  const members = await memberRepo.listMembers(uid);

  const result: MemberWithStatus[] = [];
  for (const member of members) {
    const saju = await sajuResultRepo.getSajuResult(uid, member.id);
    result.push({
      ...member,
      pipelineStatus: saju?.pipeline?.status ?? 'ready',
      isPaid: saju?.isPaid ?? false,
    });
  }

  return result;
}

/**
 * 멤버 단건 조회
 */
export async function getMember(uid: string, memberId: string): Promise<Member> {
  const member = await memberRepo.getMemberById(uid, memberId);
  if (!member) throw new NotFoundError('멤버');
  return member;
}

/**
 * 멤버 삭제 (연쇄 삭제 포함)
 */
export async function deleteMember(uid: string, memberId: string): Promise<void> {
  const member = await memberRepo.getMemberById(uid, memberId);
  if (!member) throw new NotFoundError('멤버');

  await memberRepo.deleteMember(uid, memberId);
}

/** 멤버 입력 검증 */
function validateMemberInput(dto: CreateMemberDTO): void {
  const errors: Array<{ field: string; message: string }> = [];

  if (!dto.name?.trim()) {
    errors.push({ field: 'name', message: '이름을 입력해주세요.' });
  }

  if (!['M', 'F'].includes(dto.gender)) {
    errors.push({ field: 'gender', message: '성별을 선택해주세요.' });
  }

  if (!['solar', 'lunar'].includes(dto.calendarType)) {
    errors.push({ field: 'calendarType', message: '양력/음력을 선택해주세요.' });
  }

  if (!dto.birthDate || !validateSolarDate(dto.birthDate)) {
    errors.push({ field: 'birthDate', message: '유효한 생년월일을 입력해주세요. (1900-01-01 ~ 2100-09-23)' });
  }

  if (dto.birthTime && !validateTime(dto.birthTime)) {
    errors.push({ field: 'birthTime', message: '유효한 시간 형식이 아닙니다. (HH:MM)' });
  }

  if (dto.isLeapMonth && dto.calendarType !== 'lunar') {
    errors.push({ field: 'isLeapMonth', message: '윤달은 음력에서만 선택할 수 있습니다.' });
  }

  if (errors.length > 0) {
    throw new ValidationError('입력값을 확인해주세요.', errors);
  }
}
