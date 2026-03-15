'use client';

import { useState } from 'react';
import { getAuth } from '@/lib/firebase/client';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

export default function LoginPage() {
  const [loading, setLoading] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setLoading('google');
    try {
      const auth = getAuth();
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      window.location.href = '/service/saju';
    } catch (error) {
      console.error('Google 로그인 실패:', error);
    } finally {
      setLoading(null);
    }
  };

  const handleKakaoLogin = () => {
    setLoading('kakao');
    const clientId = process.env.NEXT_PUBLIC_KAKAO_CLIENT_ID;
    const redirectUri = `${window.location.origin}/api/auth/kakao-redirect`;
    window.location.href = `https://kauth.kakao.com/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code`;
  };

  const handleNaverLogin = () => {
    setLoading('naver');
    const clientId = process.env.NEXT_PUBLIC_NAVER_CLIENT_ID;
    const redirectUri = `${window.location.origin}/api/auth/naver-callback`;
    const state = Math.random().toString(36).slice(2);
    window.location.href = `https://nid.naver.com/oauth2.0/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&state=${state}`;
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6">
      <div className="w-full max-w-sm">
        {/* 헤더 */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-primary-800 mb-2">알비채</h1>
          <p className="text-gray-500">로그인하고 무료 1츄르 받기</p>
        </div>

        {/* 소셜 로그인 버튼 */}
        <div className="space-y-3">
          <button
            onClick={handleKakaoLogin}
            disabled={loading !== null}
            className="w-full py-3.5 px-4 bg-[#FEE500] hover:bg-[#FDD835] text-[#191919] font-medium rounded-xl flex items-center justify-center gap-3 transition-colors disabled:opacity-50"
          >
            <KakaoIcon />
            {loading === 'kakao' ? '로그인 중...' : '카카오로 시작하기'}
          </button>

          <button
            onClick={handleNaverLogin}
            disabled={loading !== null}
            className="w-full py-3.5 px-4 bg-[#03C75A] hover:bg-[#02B351] text-white font-medium rounded-xl flex items-center justify-center gap-3 transition-colors disabled:opacity-50"
          >
            <NaverIcon />
            {loading === 'naver' ? '로그인 중...' : '네이버로 시작하기'}
          </button>

          <button
            onClick={handleGoogleLogin}
            disabled={loading !== null}
            className="w-full py-3.5 px-4 bg-white hover:bg-gray-50 text-gray-700 font-medium rounded-xl flex items-center justify-center gap-3 transition-colors border border-gray-200 disabled:opacity-50"
          >
            <GoogleIcon />
            {loading === 'google' ? '로그인 중...' : 'Google로 시작하기'}
          </button>
        </div>

        <p className="mt-8 text-center text-xs text-gray-400">
          로그인 시 서비스 이용약관 및 개인정보 처리방침에 동의합니다.
        </p>
      </div>
    </div>
  );
}

function KakaoIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M10 3C5.58 3 2 5.79 2 9.21c0 2.17 1.44 4.08 3.62 5.17l-.92 3.38c-.08.29.25.52.5.35l4.01-2.67c.26.02.52.04.79.04 4.42 0 8-2.79 8-6.27S14.42 3 10 3z" fill="#191919"/>
    </svg>
  );
}

function NaverIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M13.37 10.57L6.36 3H3v14h3.63V9.43L13.64 17H17V3h-3.63v7.57z" fill="white"/>
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20">
      <path d="M19.6 10.23c0-.68-.06-1.36-.17-2.02H10v3.84h5.38a4.6 4.6 0 01-2 3.02v2.5h3.24c1.9-1.74 2.98-4.31 2.98-7.34z" fill="#4285F4"/>
      <path d="M10 20c2.7 0 4.96-.9 6.62-2.43l-3.24-2.5c-.89.6-2.04.96-3.38.96-2.6 0-4.8-1.76-5.58-4.12H1.07v2.58A9.99 9.99 0 0010 20z" fill="#34A853"/>
      <path d="M4.42 11.91A5.99 5.99 0 014.1 10c0-.66.12-1.31.32-1.91V5.51H1.07A9.99 9.99 0 000 10c0 1.61.39 3.14 1.07 4.49l3.35-2.58z" fill="#FBBC05"/>
      <path d="M10 3.96c1.47 0 2.78.5 3.82 1.5l2.86-2.87C14.96.99 12.7 0 10 0 6.09 0 2.71 2.24 1.07 5.51l3.35 2.58C5.2 5.72 7.4 3.96 10 3.96z" fill="#EA4335"/>
    </svg>
  );
}
