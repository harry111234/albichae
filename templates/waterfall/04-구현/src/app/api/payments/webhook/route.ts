import { NextRequest } from 'next/server';
import * as paymentService from '@/lib/services/payment.service';
import { successResponse, errorResponse } from '@/lib/utils/api-response';

/** POST /api/payments/webhook — PG 결제 완료 웹훅 */
export async function POST(request: NextRequest) {
  try {
    // TODO: PG 서명 검증
    const payload = await request.json();

    await paymentService.handleWebhook(payload);
    return successResponse({ received: true });
  } catch (error) {
    console.error('[payments/webhook]', error);
    return errorResponse('INTERNAL_ERROR', '웹훅 처리 중 오류가 발생했습니다.', 500);
  }
}
