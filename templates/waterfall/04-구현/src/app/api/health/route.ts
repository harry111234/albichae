import { successResponse } from '@/lib/utils/api-response';

/** GET /api/health — 헬스 체크 */
export async function GET() {
  return successResponse({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
}
