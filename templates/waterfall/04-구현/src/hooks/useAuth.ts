'use client';

import { useSession, signOut as nextAuthSignOut } from 'next-auth/react';

export function useAuth() {
  const { data: session, status } = useSession();

  return {
    user: session?.user ?? null,
    loading: status === 'loading',
    isAuthenticated: status === 'authenticated',
    signOut: () => nextAuthSignOut({ callbackUrl: '/' }),
  };
}
