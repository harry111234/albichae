import * as sajuResultRepo from '@/lib/repositories/saju-result.repository';
import * as memberRepo from '@/lib/repositories/member.repository';
import * as creditService from './credit.service';
import { createAIProvider } from '@/lib/ai/provider';
import { buildSajuPrompt } from '@/lib/ai/prompts/saju.prompt';
import { NotFoundError, ConflictError } from '@/lib/utils/errors';
import { CONTENT_PRICES } from '@/lib/constants/credit';
import type { SajuResult, SajuStatusResponse, SajuAnalysis } from '@/types';

const MAX_RETRIES = 3;

/**
 * 사주 분석 상태 조회
 */
export async function getStatus(uid: string, memberId: string): Promise<SajuStatusResponse> {
  const member = await memberRepo.getMemberById(uid, memberId);
  if (!member) throw new NotFoundError('멤버');

  const saju = await sajuResultRepo.getSajuResult(uid, memberId);

  return {
    memberId,
    memberName: member.name,
    pipelineStatus: saju?.pipelineStatus ?? 'ready',
    isPaid: saju?.isPaid ?? false,
    errorMessage: saju?.errorMessage ?? null,
  };
}

/**
 * 사주 결과 결제 및 열람 (1츄르)
 */
export async function payAndUnlock(uid: string, memberId: string): Promise<SajuResult> {
  const saju = await sajuResultRepo.getSajuResult(uid, memberId);
  if (!saju) throw new NotFoundError('사주 결과');

  if (saju.isPaid) throw new ConflictError('이미 결제된 사주 결과입니다.');
  if (saju.pipelineStatus !== 'completed') {
    throw new ConflictError('사주 분석이 아직 완료되지 않았습니다.');
  }

  // 츄르 차감
  await creditService.useCredit(uid, CONTENT_PRICES.SAJU_RESULT, '사주 결과 열람');

  // 결제 완료 처리
  await sajuResultRepo.markAsPaid(uid, memberId);

  // 업데이트된 결과 반환
  const updated = await sajuResultRepo.getSajuResult(uid, memberId);
  return updated!;
}

/**
 * 사주 결과 조회 (결제 여부 확인)
 */
export async function getResult(uid: string, memberId: string): Promise<SajuResult> {
  const saju = await sajuResultRepo.getSajuResult(uid, memberId);
  if (!saju) throw new NotFoundError('사주 결과');
  return saju;
}

/**
 * AI 사주 분석 실행
 * API route에서 waitUntil()로 비동기 호출됩니다.
 */
export async function runAnalysis(uid: string, memberId: string): Promise<void> {
  const member = await memberRepo.getMemberById(uid, memberId);
  if (!member) throw new NotFoundError('멤버');

  // 파이프라인 상태: computing
  await sajuResultRepo.updatePipelineStatus(uid, memberId, 'computing');

  try {
    const ai = createAIProvider();
    const messages = buildSajuPrompt(member);
    const response = await ai.chat(messages, { responseFormat: 'json' });
    const result: SajuAnalysis = JSON.parse(response);

    // 파이프라인 상태: completed
    await sajuResultRepo.updatePipelineStatus(uid, memberId, 'completed', { result });
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류';

    // 재시도 로직
    const saju = await sajuResultRepo.getSajuResult(uid, memberId);
    const retryCount = saju?.retryCount ?? 0;

    if (retryCount < MAX_RETRIES) {
      await sajuResultRepo.updatePipelineStatus(uid, memberId, 'ready', {
        errorMessage: `재시도 ${retryCount + 1}/${MAX_RETRIES}: ${message}`,
        retryCount: retryCount + 1,
      });
    } else {
      await sajuResultRepo.updatePipelineStatus(uid, memberId, 'error', { errorMessage: message });
    }
  }
}
