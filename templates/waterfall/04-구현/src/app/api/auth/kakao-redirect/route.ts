import { NextRequest } from 'next/server';
import { handleKakaoCallback } from '@/lib/services/auth.service';
import { successResponse, errorResponse } from '@/lib/utils/api-response';

export async function POST(request: NextRequest) {
  try {
    const { code, redirectUri } = await request.json();

    if (!code || !redirectUri) {
      return errorResponse('VALIDATION_ERROR', 'code와 redirectUri가 필요합니다.', 400);
    }

    const result = await handleKakaoCallback(code, redirectUri);
    return successResponse(result);
  } catch (error) {
    console.error('[auth/kakao-redirect]', error);
    return errorResponse('INTERNAL_ERROR', '카카오 로그인 처리 중 오류가 발생했습니다.', 500);
  }
}
