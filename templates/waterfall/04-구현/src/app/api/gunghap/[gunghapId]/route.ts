import { NextRequest } from 'next/server';
import * as gunghapService from '@/lib/services/gunghap.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';
import { AppError } from '@/lib/utils/errors';

type Params = { params: Promise<{ gunghapId: string }> };

/** GET /api/gunghap/:gunghapId — 궁합 결과 조회 */
export async function GET(request: NextRequest, { params }: Params) {
  const authResult = await withAuth(request);
  if (isAuthError(authResult)) return authResult;

  try {
    const { gunghapId } = await params;
    const result = await gunghapService.getResult(authResult.uid, gunghapId);
    return successResponse(result);
  } catch (error) {
    if (error instanceof AppError) {
      return errorResponse(error.code, error.message, error.httpStatus);
    }
    console.error('[gunghap/:id GET]', error);
    return errorResponse('INTERNAL_ERROR', '궁합 조회 중 오류가 발생했습니다.', 500);
  }
}

/** DELETE /api/gunghap/:gunghapId — 궁합 삭제 */
export async function DELETE(request: NextRequest, { params }: Params) {
  const authResult = await withAuth(request);
  if (isAuthError(authResult)) return authResult;

  try {
    const { gunghapId } = await params;
    await gunghapService.deleteGunghap(authResult.uid, gunghapId);
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof AppError) {
      return errorResponse(error.code, error.message, error.httpStatus);
    }
    console.error('[gunghap/:id DELETE]', error);
    return errorResponse('INTERNAL_ERROR', '궁합 삭제 중 오류가 발생했습니다.', 500);
  }
}
