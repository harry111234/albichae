import { NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/services/auth.service';
import { withAuth, isAuthError } from '@/lib/utils/with-auth';
import { successResponse, errorResponse } from '@/lib/utils/api-response';

export async function GET(request: NextRequest) {
  const authResult = await withAuth(request);
  if (isAuthError(authResult)) return authResult;

  try {
    const user = await getCurrentUser(authResult.uid);
    if (!user) {
      return errorResponse('NOT_FOUND', '사용자를 찾을 수 없습니다.', 404);
    }

    return successResponse({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      provider: user.provider,
      role: user.role,
      credit: user.credit,
      creditNyang: user.creditNyang,
    });
  } catch (error) {
    console.error('[auth/me]', error);
    return errorResponse('INTERNAL_ERROR', '사용자 정보 조회 중 오류가 발생했습니다.', 500);
  }
}
