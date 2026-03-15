import { NextRequest } from 'next/server';
import * as paymentService from '@/lib/services/payment.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';
import { AppError } from '@/lib/utils/errors';

/** POST /api/payments/checkout — 결제 체크아웃 생성 */
export async function POST(request: NextRequest) {
  const authResult = await withAuth(request);
  if (isAuthError(authResult)) return authResult;

  try {
    const { packageId, returnUrl } = await request.json();

    if (!packageId || !returnUrl) {
      return errorResponse('VALIDATION_ERROR', 'packageId와 returnUrl이 필요합니다.', 400);
    }

    const result = await paymentService.createCheckout(authResult.uid, packageId, returnUrl);
    return successResponse(result);
  } catch (error) {
    if (error instanceof AppError) {
      return errorResponse(error.code, error.message, error.httpStatus);
    }
    console.error('[payments/checkout]', error);
    return errorResponse('INTERNAL_ERROR', '결제 생성 중 오류가 발생했습니다.', 500);
  }
}
