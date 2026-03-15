import { NextRequest } from 'next/server';
import * as sajuService from '@/lib/services/saju.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';
import { AppError } from '@/lib/utils/errors';

type Params = { params: Promise<{ memberId: string }> };

/** GET /api/members/:memberId/saju/result — 사주 결과 조회 */
export async function GET(request: NextRequest, { params }: Params) {
  const authResult = await withAuth(request);
  if (isAuthError(authResult)) return authResult;

  try {
    const { memberId } = await params;
    const result = await sajuService.getResult(authResult.uid, memberId);
    return successResponse(result);
  } catch (error) {
    if (error instanceof AppError) {
      return errorResponse(error.code, error.message, error.httpStatus);
    }
    console.error('[saju/result]', error);
    return errorResponse('INTERNAL_ERROR', '사주 결과 조회 중 오류가 발생했습니다.', 500);
  }
}
