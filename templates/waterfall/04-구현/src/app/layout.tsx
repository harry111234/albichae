import type { Metadata } from 'next';
import { SessionProvider } from 'next-auth/react';
import './globals.css';

export const metadata: Metadata = {
  title: '알비채 - AI 사주/궁합/운세',
  description: 'AI 기반 사주팔자, 궁합, 일일운세 분석 서비스',
  keywords: ['사주', '궁합', '운세', 'AI', '사주팔자'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-gradient-to-b from-amber-50 to-white">
        <SessionProvider>
          <main className="mx-auto max-w-lg min-h-screen">
            {children}
          </main>
        </SessionProvider>
      </body>
    </html>
  );
}
