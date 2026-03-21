import { NextRequest } from 'next/server';
import { waitUntil } from '@vercel/functions';
import * as gunghapService from '@/lib/services/gunghap.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';
import { AppError } from '@/lib/utils/errors';

/** GET /api/gunghap — 궁합 목록 조회 */
export async function GET() {
  const authResult = await withAuth();
  if (isAuthError(authResult)) return authResult;

  try {
    const list = await gunghapService.listGunghap(authResult.uid);
    return successResponse(list);
  } catch (error) {
    console.error('[gunghap GET]', error);
    return errorResponse('INTERNAL_ERROR', '궁합 목록 조회 중 오류가 발생했습니다.', 500);
  }
}

/** POST /api/gunghap — 궁합 분석 생성 */
export async function POST(request: NextRequest) {
  const authResult = await withAuth();
  if (isAuthError(authResult)) return authResult;

  try {
    const body = await request.json();
    const result = await gunghapService.createGunghap(authResult.uid, body);

    // 궁합 분석을 백그라운드에서 비동기 실행
    waitUntil(gunghapService.runAnalysis(result.id));

    return successResponse(result, 201);
  } catch (error) {
    if (error instanceof AppError) {
      return errorResponse(error.code, error.message, error.httpStatus, error.details);
    }
    console.error('[gunghap POST]', error);
    return errorResponse('INTERNAL_ERROR', '궁합 생성 중 오류가 발생했습니다.', 500);
  }
}
