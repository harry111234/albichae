import { NextResponse } from 'next/server';
import type { ApiResponse, ApiError } from '@/types';

/** 성공 응답 생성 */
export function successResponse<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      data,
      error: null,
      meta: { timestamp: new Date().toISOString() },
    },
    { status },
  );
}

/** 에러 응답 생성 */
export function errorResponse(
  code: string,
  message: string,
  httpStatus: number,
  details?: Array<{ field: string; message: string }>,
): NextResponse<ApiResponse<null>> {
  return NextResponse.json(
    {
      data: null,
      error: { code, message, httpStatus, details },
      meta: { timestamp: new Date().toISOString() },
    },
    { status: httpStatus },
  );
}
