import { NextRequest } from 'next/server';
import * as gunghapService from '@/lib/services/gunghap.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';
import { AppError } from '@/lib/utils/errors';

type Params = { params: Promise<{ gunghapId: string }> };

/** POST /api/gunghap/:gunghapId/pay — 궁합 결과 결제 (1츄르) */
export async function POST(request: NextRequest, { params }: Params) {
  const authResult = await withAuth(request);
  if (isAuthError(authResult)) return authResult;

  try {
    const { gunghapId } = await params;
    const result = await gunghapService.payAndUnlock(authResult.uid, gunghapId);
    return successResponse(result);
  } catch (error) {
    if (error instanceof AppError) {
      return errorResponse(error.code, error.message, error.httpStatus);
    }
    console.error('[gunghap/pay]', error);
    return errorResponse('INTERNAL_ERROR', '궁합 결제 처리 중 오류가 발생했습니다.', 500);
  }
}
