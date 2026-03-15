import { NextRequest } from 'next/server';
import * as fortuneService from '@/lib/services/fortune.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';
import { AppError } from '@/lib/utils/errors';

/** POST /api/fortune/daily-senggibokduck/detail — 일일운세 상세 결제 (1냥) */
export async function POST(request: NextRequest) {
  const authResult = await withAuth(request);
  if (isAuthError(authResult)) return authResult;

  try {
    const { memberId, dateKey } = await request.json();

    if (!memberId || !dateKey) {
      return errorResponse('VALIDATION_ERROR', 'memberId와 dateKey가 필요합니다.', 400);
    }

    const result = await fortuneService.payDailyDetail(authResult.uid, memberId, dateKey);
    return successResponse(result);
  } catch (error) {
    if (error instanceof AppError) {
      return errorResponse(error.code, error.message, error.httpStatus);
    }
    console.error('[fortune/detail]', error);
    return errorResponse('INTERNAL_ERROR', '운세 상세 결제 중 오류가 발생했습니다.', 500);
  }
}
