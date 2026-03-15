import { type NextRequest } from 'next/server';
import { getAdminAuth } from '@/lib/firebase/admin';
import { errorResponse } from './api-response';

export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  role: string;
}

export type AuthenticatedRequest = NextRequest & {
  user: AuthenticatedUser;
};

/**
 * API Route 인증 미들웨어
 * Firebase ID Token을 검증하고 요청에 사용자 정보를 주입
 */
export async function withAuth(
  request: NextRequest,
): Promise<AuthenticatedUser | ReturnType<typeof errorResponse>> {
  const authHeader = request.headers.get('Authorization');

  if (!authHeader?.startsWith('Bearer ')) {
    return errorResponse('UNAUTHORIZED', '인증 토큰이 필요합니다.', 401);
  }

  const idToken = authHeader.slice(7);

  try {
    const adminAuth = await getAdminAuth();
    const decoded = await adminAuth.verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      role: decoded.role ?? 'USER',
    };
  } catch {
    return errorResponse('UNAUTHORIZED', '유효하지 않은 인증 토큰입니다.', 401);
  }
}

/** withAuth 결과가 에러 응답인지 확인 */
export function isAuthError(
  result: AuthenticatedUser | ReturnType<typeof errorResponse>,
): result is ReturnType<typeof errorResponse> {
  return result instanceof Response;
}
