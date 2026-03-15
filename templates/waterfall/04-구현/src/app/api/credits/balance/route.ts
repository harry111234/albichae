import { NextRequest } from 'next/server';
import * as creditService from '@/lib/services/credit.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';

/** GET /api/credits/balance — 크레딧 잔액 조회 */
export async function GET(request: NextRequest) {
  const authResult = await withAuth(request);
  if (isAuthError(authResult)) return authResult;

  try {
    const balance = await creditService.getBalance(authResult.uid);
    return successResponse(balance);
  } catch (error) {
    console.error('[credits/balance]', error);
    return errorResponse('INTERNAL_ERROR', '잔액 조회 중 오류가 발생했습니다.', 500);
  }
}
