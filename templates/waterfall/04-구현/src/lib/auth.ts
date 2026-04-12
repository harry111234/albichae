import NextAuth from 'next-auth';
import type { Provider } from 'next-auth';
import KakaoProvider from 'next-auth/providers/kakao';
import NaverProvider from 'next-auth/providers/naver';
import GoogleProvider from 'next-auth/providers/google';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { eq } from 'drizzle-orm';
import { getDbPool } from './db';
import * as schema from './db/schema';

const providers: Provider[] = [];

if (process.env.KAKAO_CLIENT_ID && process.env.KAKAO_CLIENT_SECRET) {
  providers.push(
    KakaoProvider({
      clientId: process.env.KAKAO_CLIENT_ID,
      clientSecret: process.env.KAKAO_CLIENT_SECRET,
    }),
  );
}

if (process.env.NAVER_CLIENT_ID && process.env.NAVER_CLIENT_SECRET) {
  providers.push(
    NaverProvider({
      clientId: process.env.NAVER_CLIENT_ID,
      clientSecret: process.env.NAVER_CLIENT_SECRET,
    }),
  );
}

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  adapter: DrizzleAdapter(getDbPool()),
  debug: process.env.NODE_ENV === 'development',
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;

        const db = getDbPool();
        const dbUser = await db.query.users.findFirst({
          where: eq(schema.users.id, user.id),
          columns: { role: true, credit: true, creditNyang: true },
        });

        if (dbUser) {
          (session.user as any).role = dbUser.role;
          (session.user as any).credit = dbUser.credit;
          (session.user as any).creditNyang = dbUser.creditNyang;
        }
      }
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.id) return;

      const db = getDbPool();
      const welcomeBonus = 1;

      await db
        .update(schema.users)
        .set({ credit: welcomeBonus })
        .where(eq(schema.users.id, user.id));

      await db.insert(schema.creditTransactions).values({
        userId: user.id,
        type: 'earn',
        creditType: 'churr',
        amount: welcomeBonus,
        balanceBefore: 0,
        balanceAfter: welcomeBonus,
        reason: '회원가입 환영 보너스',
      });
    },
  },
  pages: {
    signIn: '/auth/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
});
