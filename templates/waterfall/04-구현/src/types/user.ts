/** 사용자 역할 */
export type UserRole = 'USER' | 'ADMIN';

/** OAuth 제공자 */
export type AuthProvider = 'kakao' | 'naver' | 'google' | 'email';

/** 사용자 (Firestore: users/{uid}) */
export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  provider: AuthProvider;
  role: UserRole;
  credit: number;
  creditNyang: number;
  createdAt: Date;
  lastLoginAt: Date;
  updatedAt: Date;
}

/** 인증 결과 */
export interface AuthResult {
  customToken: string;
  isNewUser: boolean;
  user: Pick<User, 'uid' | 'email' | 'displayName' | 'provider'>;
}

/** 현재 사용자 정보 (API /auth/me 응답) */
export interface CurrentUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  provider: AuthProvider;
  role: UserRole;
  credit: number;
  creditNyang: number;
}
