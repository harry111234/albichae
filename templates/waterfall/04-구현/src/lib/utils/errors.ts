/** 애플리케이션 기본 에러 */
export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public httpStatus: number,
    public details?: Array<{ field: string; message: string }>,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Array<{ field: string; message: string }>) {
    super('VALIDATION_ERROR', message, 400, details);
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = '인증이 필요합니다.') {
    super('UNAUTHORIZED', message, 401);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AppError {
  constructor(message = '접근 권한이 없습니다.') {
    super('FORBIDDEN', message, 403);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super('NOT_FOUND', `${resource}을(를) 찾을 수 없습니다.`, 404);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super('CONFLICT', message, 409);
    this.name = 'ConflictError';
  }
}

export class InsufficientCreditError extends AppError {
  constructor(required: string) {
    super('INSUFFICIENT_CREDIT', `${required}이(가) 부족합니다.`, 422);
    this.name = 'InsufficientCreditError';
  }
}

export class ExternalServiceError extends AppError {
  constructor(service: string, message?: string) {
    super('EXTERNAL_SERVICE_ERROR', message ?? `${service} 서비스에 일시적인 문제가 발생했습니다.`, 502);
    this.name = 'ExternalServiceError';
  }
}
