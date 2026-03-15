import Link from 'next/link';

export default function ServiceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen">
      {/* 헤더 */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-sm border-b border-gray-100">
        <div className="flex items-center justify-between px-4 h-14">
          <Link href="/service/saju" className="text-xl font-bold text-primary-800">
            알비채
          </Link>
          <Link
            href="/payment"
            className="flex items-center gap-1 px-3 py-1.5 bg-primary-50 rounded-full text-sm font-medium text-primary-800"
          >
            <span>🐱</span>
            <span>충전</span>
          </Link>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <div className="flex-1 pb-20">
        {children}
      </div>

      {/* 하단 내비게이션 */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 z-50">
        <div className="mx-auto max-w-lg grid grid-cols-4 h-16">
          <NavItem href="/service/saju" icon="🔮" label="사주" />
          <NavItem href="/service/gunghap" icon="💕" label="궁합" />
          <NavItem href="/service/fortune" icon="☀️" label="운세" />
          <NavItem href="/service/mypage" icon="👤" label="마이" />
        </div>
      </nav>
    </div>
  );
}

function NavItem({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <Link href={href} className="flex flex-col items-center justify-center gap-1 text-gray-500 hover:text-primary-700 transition-colors">
      <span className="text-xl">{icon}</span>
      <span className="text-xs font-medium">{label}</span>
    </Link>
  );
}
