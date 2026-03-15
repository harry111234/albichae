import type { App } from 'firebase-admin/app';
import type { Auth } from 'firebase-admin/auth';
import type { Firestore } from 'firebase-admin/firestore';

let _app: App | null = null;

async function ensureApp(): Promise<App> {
  if (_app) return _app;

  const { initializeApp, getApps, cert } = await import('firebase-admin/app');

  if (getApps().length > 0) {
    _app = getApps()[0];
    return _app;
  }

  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (projectId && clientEmail && privateKey) {
    _app = initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    });
  } else {
    _app = initializeApp({ projectId: projectId || 'demo-albichae' });
  }

  return _app;
}

export async function getAdminAuth(): Promise<Auth> {
  const app = await ensureApp();
  const { getAuth } = await import('firebase-admin/auth');
  return getAuth(app);
}

export async function getAdminDb(): Promise<Firestore> {
  const app = await ensureApp();
  const { getFirestore } = await import('firebase-admin/firestore');
  return getFirestore(app);
}
