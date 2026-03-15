import { NextRequest } from 'next/server';
import * as creditService from '@/lib/services/credit.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';
import { AppError } from '@/lib/utils/errors';

/** POST /api/credits/nyang/exchange — 냥→츄르 환전 (3냥=1츄르) */
export async function POST(request: NextRequest) {
  const authResult = await withAuth(request);
  if (isAuthError(authResult)) return authResult;

  try {
    const result = await creditService.exchangeNyang(authResult.uid);
    return successResponse(result);
  } catch (error) {
    if (error instanceof AppError) {
      return errorResponse(error.code, error.message, error.httpStatus);
    }
    console.error('[credits/exchange]', error);
    return errorResponse('INTERNAL_ERROR', '환전 처리 중 오류가 발생했습니다.', 500);
  }
}
