import { auth } from '@/lib/auth';
import { errorResponse } from './api-response';

export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  role: string;
}

/**
 * API Route 인증 미들웨어
 * NextAuth 세션을 검증하고 사용자 정보를 반환
 */
export async function withAuth(): Promise<AuthenticatedUser | Response> {
  const session = await auth();

  if (!session?.user?.id) {
    return errorResponse('UNAUTHORIZED', '인증이 필요합니다.', 401);
  }

  return {
    uid: session.user.id,
    email: session.user.email ?? null,
    role: (session.user as any).role ?? 'USER',
  };
}

/** withAuth 결과가 에러 응답인지 확인 */
export function isAuthError(
  result: AuthenticatedUser | Response,
): result is Response {
  return result instanceof Response;
}
