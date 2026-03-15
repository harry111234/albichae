import * as fortuneRepo from '@/lib/repositories/fortune.repository';
import * as memberRepo from '@/lib/repositories/member.repository';
import * as creditService from './credit.service';
import { calculateDailyFortune } from '@/lib/fortune/calculator';
import { NotFoundError } from '@/lib/utils/errors';
import { CONTENT_PRICES } from '@/lib/constants/credit';
import type { FortuneResult, FortuneDetailResult } from '@/types';

/**
 * 일일운세 조회 (생기복덕법)
 * 캐시 히트 시 기존 결과 반환, 미스 시 새로 계산
 */
export async function getDailySenggibokduck(
  uid: string,
  memberId: string,
  today: string, // YYYY-MM-DD (KST)
): Promise<FortuneResult> {
  // 캐시 확인
  const cached = await fortuneRepo.getFortuneByDate(uid, memberId, today);
  if (cached) return cached;

  // 멤버 정보 조회
  const member = await memberRepo.getMemberById(uid, memberId);
  if (!member) throw new NotFoundError('멤버');

  // 생기복덕 계산
  const birthYear = parseInt(member.birthDate.split('-')[0], 10);
  const fortune = calculateDailyFortune(birthYear, today);

  // 결과 저장
  const result: Omit<FortuneResult, 'memberId'> = {
    dateKey: today,
    memberName: member.name,
    fortuneLevel: fortune.level,
    fortuneTitle: fortune.name,
    message: fortune.message,
    isPaidDetail: false,
    detailResult: null,
    paidDetailAt: null,
    createdAt: new Date(),
  };

  await fortuneRepo.saveFortuneResult(uid, memberId, result);

  return { ...result, memberId };
}

/**
 * 일일운세 상세 보기 결제 (1냥)
 */
export async function payDailyDetail(
  uid: string,
  memberId: string,
  dateKey: string,
): Promise<FortuneResult> {
  const fortune = await fortuneRepo.getFortuneByDate(uid, memberId, dateKey);
  if (!fortune) throw new NotFoundError('운세 결과');

  if (fortune.isPaidDetail) return fortune;

  // 냥 차감
  await creditService.useNyang(uid, CONTENT_PRICES.DAILY_FORTUNE_DETAIL, '일일운세 상세 보기');

  // AI로 상세 결과 생성 (간단 버전 - 실제로는 AI 프롬프트 호출)
  const detail: FortuneDetailResult = {
    overallLuck: `오늘은 ${fortune.fortuneTitle}의 기운이 강한 날입니다. ${fortune.message}`,
    moneyLuck: '재물운은 안정적입니다. 큰 지출보다는 저축을 권합니다.',
    loveLuck: '대인관계에서 좋은 인연이 생길 수 있습니다.',
    healthLuck: '무리하지 않는 선에서 가벼운 운동을 추천합니다.',
    advice: '오늘 하루를 감사한 마음으로 보내시면 더 좋은 기운이 찾아올 것입니다.',
  };

  await fortuneRepo.markFortuneDetailPaid(uid, memberId, dateKey, detail);

  return {
    ...fortune,
    isPaidDetail: true,
    detailResult: detail,
    paidDetailAt: new Date(),
  };
}
