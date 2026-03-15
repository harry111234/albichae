/** 공통 API 응답 */
export interface ApiResponse<T = unknown> {
  data: T | null;
  error: ApiError | null;
  meta?: ApiMeta;
}

/** API 에러 */
export interface ApiError {
  code: string;
  message: string;
  httpStatus: number;
  details?: Array<{ field: string; message: string }>;
}

/** API 메타 정보 */
export interface ApiMeta {
  timestamp: string;
  page?: number;
  size?: number;
  totalCount?: number;
  totalPages?: number;
}
