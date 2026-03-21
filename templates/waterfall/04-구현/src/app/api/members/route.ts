import { NextRequest } from 'next/server';
import { waitUntil } from '@vercel/functions';
import * as memberService from '@/lib/services/member.service';
import * as sajuService from '@/lib/services/saju.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';
import { AppError } from '@/lib/utils/errors';

/** GET /api/members — 멤버 목록 조회 */
export async function GET() {
  const authResult = await withAuth();
  if (isAuthError(authResult)) return authResult;

  try {
    const members = await memberService.listMembersWithStatus(authResult.uid);
    return successResponse(members);
  } catch (error) {
    console.error('[members GET]', error);
    return errorResponse('INTERNAL_ERROR', '멤버 목록 조회 중 오류가 발생했습니다.', 500);
  }
}

/** POST /api/members — 멤버 생성 */
export async function POST(request: NextRequest) {
  const authResult = await withAuth();
  if (isAuthError(authResult)) return authResult;

  try {
    const body = await request.json();
    const member = await memberService.createMember(authResult.uid, body);

    // 사주 분석을 백그라운드에서 비동기 실행
    waitUntil(sajuService.runAnalysis(authResult.uid, member.id));

    return successResponse(member, 201);
  } catch (error) {
    if (error instanceof AppError) {
      return errorResponse(error.code, error.message, error.httpStatus, error.details);
    }
    console.error('[members POST]', error);
    return errorResponse('INTERNAL_ERROR', '멤버 생성 중 오류가 발생했습니다.', 500);
  }
}
