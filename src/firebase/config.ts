import { initializeApp, getApps, deleteApp, FirebaseApp } from 'firebase/app';
import { getDatabase, Database } from 'firebase/database';

const STORAGE_KEY = 'twoofus_firebase_config';

export interface FirebaseConfigObj {
  apiKey: string;
  authDomain?: string;
  databaseURL: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

const DEFAULT_FIREBASE_CONFIG: FirebaseConfigObj = {
  apiKey: 'AIzaSyA2Vr4CYAL9y0zlIKlPo7Tnyt5epx3JyrQ',
  authDomain: 'abderrahmane-bd.firebaseapp.com',
  databaseURL: 'https://abderrahmane-bd-default-rtdb.firebaseio.com',
  projectId: 'abderrahmane-bd',
  storageBucket: 'abderrahmane-bd.firebasestorage.app',
  messagingSenderId: '601403524823',
  appId: '1:601403524823:web:faf8004848f5f47ad6d292',
};

let cachedApp: FirebaseApp | null = null;
let cachedDb: Database | null = null;

export function getStoredFirebaseConfig(): FirebaseConfigObj | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FirebaseConfigObj;
      if (parsed.apiKey && parsed.databaseURL && parsed.projectId) {
        return parsed;
      }
    }
  } catch {
    // ignore invalid JSON
  }

  const envUrl = import.meta.env.VITE_FIREBASE_DATABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_FIREBASE_API_KEY as string | undefined;
  const envProject = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined;

  if (envUrl && envKey && envProject) {
    return {
      apiKey: envKey,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      databaseURL: envUrl,
      projectId: envProject,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    };
  }
  return DEFAULT_FIREBASE_CONFIG;
}

export function isFirebaseConfigured(): boolean {
  return getStoredFirebaseConfig() !== null;
}

export async function saveCustomFirebaseConfig(jsonText: string): Promise<boolean> {
  try {
    const parsed = JSON.parse(jsonText) as FirebaseConfigObj;
    if (!parsed.apiKey || !parsed.databaseURL || !parsed.projectId) {
      return false;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    if (cachedApp) {
      await deleteApp(cachedApp).catch(() => {});
      cachedApp = null;
      cachedDb = null;
    }
    return true;
  } catch {
    return false;
  }
}

export async function clearCustomFirebaseConfig(): Promise<void> {
  localStorage.removeItem(STORAGE_KEY);
  if (cachedApp) {
    await deleteApp(cachedApp).catch(() => {});
    cachedApp = null;
    cachedDb = null;
  }
}

export function getFirebaseDb(): Database | null {
  if (cachedDb) return cachedDb;
  const cfg = getStoredFirebaseConfig();
  if (!cfg) return null;

  const existing = getApps();
  cachedApp = existing.length > 0 ? existing[0] : initializeApp(cfg);
  cachedDb = getDatabase(cachedApp);
  return cachedDb;
}
