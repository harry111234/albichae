import { NextRequest } from 'next/server';
import * as memberService from '@/lib/services/member.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';
import { AppError } from '@/lib/utils/errors';

type Params = { params: Promise<{ memberId: string }> };

/** GET /api/members/:memberId — 멤버 상세 조회 */
export async function GET(request: NextRequest, { params }: Params) {
  const authResult = await withAuth(request);
  if (isAuthError(authResult)) return authResult;

  try {
    const { memberId } = await params;
    const member = await memberService.getMember(authResult.uid, memberId);
    return successResponse(member);
  } catch (error) {
    if (error instanceof AppError) {
      return errorResponse(error.code, error.message, error.httpStatus);
    }
    console.error('[members/:id GET]', error);
    return errorResponse('INTERNAL_ERROR', '멤버 조회 중 오류가 발생했습니다.', 500);
  }
}

/** DELETE /api/members/:memberId — 멤버 삭제 */
export async function DELETE(request: NextRequest, { params }: Params) {
  const authResult = await withAuth(request);
  if (isAuthError(authResult)) return authResult;

  try {
    const { memberId } = await params;
    await memberService.deleteMember(authResult.uid, memberId);
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof AppError) {
      return errorResponse(error.code, error.message, error.httpStatus);
    }
    console.error('[members/:id DELETE]', error);
    return errorResponse('INTERNAL_ERROR', '멤버 삭제 중 오류가 발생했습니다.', 500);
  }
}
