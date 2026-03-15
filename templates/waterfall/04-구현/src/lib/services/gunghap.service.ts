import * as gunghapRepo from '@/lib/repositories/gunghap.repository';
import * as memberRepo from '@/lib/repositories/member.repository';
import * as creditService from './credit.service';
import { createAIProvider } from '@/lib/ai/provider';
import { buildGunghapPrompt } from '@/lib/ai/prompts/gunghap.prompt';
import { NotFoundError, ForbiddenError, ConflictError, ValidationError } from '@/lib/utils/errors';
import { CONTENT_PRICES } from '@/lib/constants/credit';
import type { GunghapResult, CreateGunghapDTO, GunghapAnalysis } from '@/types';

/**
 * 궁합 분석 생성
 */
export async function createGunghap(uid: string, dto: CreateGunghapDTO): Promise<GunghapResult> {
  if (dto.member1Id === dto.member2Id) {
    throw new ValidationError('같은 멤버끼리는 궁합을 볼 수 없습니다.');
  }

  const member1 = await memberRepo.getMemberById(uid, dto.member1Id);
  const member2 = await memberRepo.getMemberById(uid, dto.member2Id);

  if (!member1 || !member2) throw new NotFoundError('멤버');

  return gunghapRepo.createGunghap({
    userId: uid,
    member1Id: dto.member1Id,
    member2Id: dto.member2Id,
    member1Name: member1.name,
    member2Name: member2.name,
    member1Path: `users/${uid}/members/${dto.member1Id}`,
    member2Path: `users/${uid}/members/${dto.member2Id}`,
  });
}

/**
 * 궁합 목록 조회
 */
export async function listGunghap(uid: string): Promise<GunghapResult[]> {
  return gunghapRepo.listGunghap(uid);
}

/**
 * 궁합 결과 결제 및 열람 (1츄르)
 */
export async function payAndUnlock(uid: string, gunghapId: string): Promise<GunghapResult> {
  const gunghap = await gunghapRepo.getGunghapById(gunghapId);
  if (!gunghap) throw new NotFoundError('궁합 결과');
  if (gunghap.userId !== uid) throw new ForbiddenError();
  if (gunghap.isPaid) throw new ConflictError('이미 결제된 궁합 결과입니다.');
  if (gunghap.pipeline.status !== 'completed') {
    throw new ConflictError('궁합 분석이 아직 완료되지 않았습니다.');
  }

  await creditService.useCredit(uid, CONTENT_PRICES.GUNGHAP_RESULT, '궁합 결과 열람');
  await gunghapRepo.markGunghapAsPaid(gunghapId);

  const updated = await gunghapRepo.getGunghapById(gunghapId);
  return updated!;
}

/**
 * 궁합 결과 조회
 */
export async function getResult(uid: string, gunghapId: string): Promise<GunghapResult> {
  const gunghap = await gunghapRepo.getGunghapById(gunghapId);
  if (!gunghap) throw new NotFoundError('궁합 결과');
  if (gunghap.userId !== uid) throw new ForbiddenError();
  return gunghap;
}

/**
 * 궁합 삭제 (본인 것만)
 */
export async function deleteGunghap(uid: string, gunghapId: string): Promise<void> {
  const gunghap = await gunghapRepo.getGunghapById(gunghapId);
  if (!gunghap) throw new NotFoundError('궁합 결과');
  if (gunghap.userId !== uid) throw new ForbiddenError('본인이 생성한 궁합만 삭제할 수 있습니다.');

  await gunghapRepo.deleteGunghap(gunghapId);
}

/**
 * AI 궁합 분석 실행 (Cloud Functions에서 호출)
 */
export async function runAnalysis(gunghapId: string): Promise<void> {
  const gunghap = await gunghapRepo.getGunghapById(gunghapId);
  if (!gunghap) return;

  await gunghapRepo.updateGunghapPipeline(gunghapId, 'computing');

  try {
    const member1 = await memberRepo.getMemberById(gunghap.userId, gunghap.member1Id);
    const member2 = await memberRepo.getMemberById(gunghap.userId, gunghap.member2Id);
    if (!member1 || !member2) throw new Error('멤버를 찾을 수 없습니다.');

    const ai = createAIProvider();
    const messages = buildGunghapPrompt(member1, member2);
    const response = await ai.chat(messages, { responseFormat: 'json' });
    const result: GunghapAnalysis = JSON.parse(response);

    await gunghapRepo.updateGunghapPipeline(gunghapId, 'completed', { result });
  } catch (error) {
    const message = error instanceof Error ? error.message : '분석 중 오류 발생';
    await gunghapRepo.updateGunghapPipeline(gunghapId, 'error', { errorMessage: message });
  }
}
