import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-12">
      {/* 로고 영역 */}
      <div className="mb-8 text-center">
        <h1 className="text-5xl font-bold text-primary-800 mb-2">알비채</h1>
        <p className="text-lg text-gray-600">AI가 풀어주는 나만의 사주 이야기</p>
      </div>

      {/* 메인 비주얼 */}
      <div className="w-48 h-48 bg-primary-100 rounded-full flex items-center justify-center mb-8">
        <span className="text-8xl">🐱</span>
      </div>

      {/* 서비스 소개 */}
      <div className="space-y-4 mb-12 text-center">
        <div className="flex items-center gap-3 text-gray-700">
          <span className="text-2xl">🔮</span>
          <span>AI가 분석하는 정확한 사주팔자</span>
        </div>
        <div className="flex items-center gap-3 text-gray-700">
          <span className="text-2xl">💕</span>
          <span>두 사람의 궁합을 한눈에</span>
        </div>
        <div className="flex items-center gap-3 text-gray-700">
          <span className="text-2xl">☀️</span>
          <span>매일 무료 일일운세</span>
        </div>
      </div>

      {/* CTA 버튼 */}
      <Link
        href="/auth/login"
        className="w-full max-w-xs py-4 px-6 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-2xl text-center text-lg transition-colors shadow-lg"
      >
        시작하기
      </Link>

      <p className="mt-4 text-sm text-gray-400">
        가입하면 1츄르를 무료로 드려요!
      </p>
    </div>
  );
}
