import { getAdminAuth } from '@/lib/firebase/admin';
import * as userRepo from '@/lib/repositories/user.repository';
import * as creditTxRepo from '@/lib/repositories/credit-transaction.repository';
import { WELCOME_BONUS_CREDIT } from '@/lib/constants/credit';
import type { AuthResult, User } from '@/types';

/**
 * 카카오 OAuth 콜백 처리
 * 카카오 인증 코드로 사용자 정보를 가져오고 Firebase Custom Token 생성
 */
export async function handleKakaoCallback(code: string, redirectUri: string): Promise<AuthResult> {
  const adminAuth = await getAdminAuth();

  // 1. 카카오 토큰 교환
  const tokenRes = await fetch('https://kauth.kakao.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: process.env.KAKAO_CLIENT_ID!,
      redirect_uri: redirectUri,
      code,
    }),
  });
  const tokenData = await tokenRes.json();

  // 2. 카카오 사용자 정보 조회
  const userRes = await fetch('https://kapi.kakao.com/v2/user/me', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  const kakaoUser = await userRes.json();

  const kakaoId = String(kakaoUser.id);
  const email = kakaoUser.kakao_account?.email ?? null;
  const displayName = kakaoUser.kakao_account?.profile?.nickname ?? null;
  const uid = `kakao:${kakaoId}`;

  // 3. Firebase 사용자 확인/생성
  let isNewUser = false;
  try {
    await adminAuth.getUser(uid);
  } catch {
    await adminAuth.createUser({ uid, email: email ?? undefined, displayName: displayName ?? undefined });
    isNewUser = true;
  }

  // 4. Firestore 사용자 문서 확인/생성
  const existingUser = await userRepo.getUserById(uid);
  if (!existingUser) {
    const user = await userRepo.createUser({ uid, email, displayName, provider: 'kakao' });
    isNewUser = true;

    // 가입 보너스 기록
    await creditTxRepo.recordTransaction({
      userId: uid,
      type: 'welcome_bonus',
      creditType: 'churr',
      amount: WELCOME_BONUS_CREDIT,
      balanceBefore: 0,
      balanceAfter: WELCOME_BONUS_CREDIT,
      reason: '회원가입 보너스',
    });
  } else {
    await userRepo.updateLastLogin(uid);
  }

  // 5. Firebase Custom Token 생성
  const customToken = await adminAuth.createCustomToken(uid, { role: 'USER' });

  return {
    customToken,
    isNewUser,
    user: { uid, email, displayName, provider: 'kakao' },
  };
}

/**
 * 네이버 로그인 처리
 */
export async function handleNaverLogin(accessToken: string): Promise<AuthResult> {
  const adminAuth = await getAdminAuth();

  // 네이버 사용자 정보 조회
  const res = await fetch('https://openapi.naver.com/v1/nid/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const { response: naverUser } = await res.json();

  const naverId = naverUser.id;
  const email = naverUser.email ?? null;
  const displayName = naverUser.name ?? naverUser.nickname ?? null;
  const uid = `naver:${naverId}`;

  let isNewUser = false;
  try {
    await adminAuth.getUser(uid);
  } catch {
    await adminAuth.createUser({ uid, email: email ?? undefined, displayName: displayName ?? undefined });
    isNewUser = true;
  }

  const existingUser = await userRepo.getUserById(uid);
  if (!existingUser) {
    await userRepo.createUser({ uid, email, displayName, provider: 'naver' });
    isNewUser = true;

    await creditTxRepo.recordTransaction({
      userId: uid,
      type: 'welcome_bonus',
      creditType: 'churr',
      amount: WELCOME_BONUS_CREDIT,
      balanceBefore: 0,
      balanceAfter: WELCOME_BONUS_CREDIT,
      reason: '회원가입 보너스',
    });
  } else {
    await userRepo.updateLastLogin(uid);
  }

  const customToken = await adminAuth.createCustomToken(uid, { role: 'USER' });

  return {
    customToken,
    isNewUser,
    user: { uid, email, displayName, provider: 'naver' },
  };
}

/**
 * 현재 사용자 정보 조회
 */
export async function getCurrentUser(uid: string): Promise<User | null> {
  return userRepo.getUserById(uid);
}
