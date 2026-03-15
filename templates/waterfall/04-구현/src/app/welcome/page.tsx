import Link from 'next/link';

export default function WelcomePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-12">
      <div className="text-center">
        <div className="text-7xl mb-6">🎉</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-3">환영합니다!</h1>
        <p className="text-lg text-gray-600 mb-2">
          알비채에 오신 것을 환영해요.
        </p>
        <p className="text-gray-500 mb-8">
          가입 선물로 <span className="text-primary-700 font-semibold">1츄르</span>를 드렸어요!
          <br />
          사주 분석 결과를 무료로 한 번 열어볼 수 있어요.
        </p>

        <div className="bg-primary-50 rounded-2xl p-6 mb-8">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="text-3xl">🐱</span>
            <span className="text-2xl font-bold text-primary-800">1 츄르</span>
          </div>
          <p className="text-sm text-primary-700">내 지갑에 츄르가 들어왔어요!</p>
        </div>

        <Link
          href="/service/saju"
          className="inline-block w-full max-w-xs py-4 px-6 bg-primary-500 hover:bg-primary-600 text-white font-semibold rounded-2xl text-center text-lg transition-colors"
        >
          사주 보러 가기
        </Link>
      </div>
    </div>
  );
}
