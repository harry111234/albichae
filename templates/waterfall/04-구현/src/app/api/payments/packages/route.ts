export const dynamic = 'force-dynamic';

import * as paymentService from '@/lib/services/payment.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';

/** GET /api/payments/packages — 츄르 패키지 목록 */
export async function GET() {
  const authResult = await withAuth();
  if (isAuthError(authResult)) return authResult;

  try {
    const packages = await paymentService.getPackages();
    return successResponse(packages);
  } catch (error) {
    console.error('[payments/packages]', error);
    return errorResponse('INTERNAL_ERROR', '패키지 조회 중 오류가 발생했습니다.', 500);
  }
}
