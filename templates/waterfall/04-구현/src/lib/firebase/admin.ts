import { initializeApp, getApps, cert, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

function getAdminApp(): App {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (projectId && clientEmail && privateKey) {
    return initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    });
  }

  // 환경변수 미설정 시 (빌드 타임, 로컬 에뮬레이터)
  return initializeApp({ projectId: projectId || 'demo-albichae' });
}

let _app: App | null = null;

function ensureApp(): App {
  if (!_app) {
    _app = getAdminApp();
  }
  return _app;
}

// Lazy 초기화 (빌드 타임에 Firebase 초기화 방지)
export const adminAuth: Auth = new Proxy({} as Auth, {
  get(_, prop) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (getAuth(ensureApp()) as any)[prop];
  },
});

export const adminDb: Firestore = new Proxy({} as Firestore, {
  get(_, prop) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (getFirestore(ensureApp()) as any)[prop];
  },
});
