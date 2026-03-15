import { NextRequest } from 'next/server';
import { handleNaverLogin } from '@/lib/services/auth.service';
import { successResponse, errorResponse } from '@/lib/utils/api-response';

export async function POST(request: NextRequest) {
  try {
    const { accessToken } = await request.json();

    if (!accessToken) {
      return errorResponse('VALIDATION_ERROR', 'accessToken이 필요합니다.', 400);
    }

    const result = await handleNaverLogin(accessToken);
    return successResponse(result);
  } catch (error) {
    console.error('[auth/naver-login]', error);
    return errorResponse('INTERNAL_ERROR', '네이버 로그인 처리 중 오류가 발생했습니다.', 500);
  }
}
