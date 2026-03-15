import { NextRequest } from 'next/server';
import * as sajuService from '@/lib/services/saju.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';
import { AppError } from '@/lib/utils/errors';

type Params = { params: Promise<{ memberId: string }> };

/** POST /api/members/:memberId/saju/pay — 사주 결과 결제 (1츄르) */
export async function POST(request: NextRequest, { params }: Params) {
  const authResult = await withAuth(request);
  if (isAuthError(authResult)) return authResult;

  try {
    const { memberId } = await params;
    const result = await sajuService.payAndUnlock(authResult.uid, memberId);
    return successResponse(result);
  } catch (error) {
    if (error instanceof AppError) {
      return errorResponse(error.code, error.message, error.httpStatus);
    }
    console.error('[saju/pay]', error);
    return errorResponse('INTERNAL_ERROR', '사주 결제 처리 중 오류가 발생했습니다.', 500);
  }
}
