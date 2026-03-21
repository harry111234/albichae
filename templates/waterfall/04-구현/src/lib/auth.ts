import NextAuth from 'next-auth';
import type { NextAuthConfig } from 'next-auth';
import KakaoProvider from 'next-auth/providers/kakao';
import NaverProvider from 'next-auth/providers/naver';
import GoogleProvider from 'next-auth/providers/google';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { eq } from 'drizzle-orm';
import { getDb } from './db';
import * as schema from './db/schema';

const config: NextAuthConfig = {
  providers: [
    KakaoProvider({
      clientId: process.env.KAKAO_CLIENT_ID!,
      clientSecret: process.env.KAKAO_CLIENT_SECRET!,
    }),
    NaverProvider({
      clientId: process.env.NAVER_CLIENT_ID!,
      clientSecret: process.env.NAVER_CLIENT_SECRET!,
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;

        const db = getDb();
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

      const db = getDb();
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
};

function getAuthConfig(): NextAuthConfig {
  return {
    ...config,
    adapter: DrizzleAdapter(getDb()),
  };
}

let _auth: ReturnType<typeof NextAuth> | null = null;

function getLazyAuth() {
  if (!_auth) {
    _auth = NextAuth(getAuthConfig());
  }
  return _auth;
}

export const handlers = {
  GET: (req: any) => getLazyAuth().handlers.GET(req),
  POST: (req: any) => getLazyAuth().handlers.POST(req),
};

export const auth = () => (getLazyAuth().auth as any)();
export const signIn = (provider?: string, options?: any) =>
  (getLazyAuth().signIn as any)(provider, options);
export const signOut = (options?: any) =>
  (getLazyAuth().signOut as any)(options);
