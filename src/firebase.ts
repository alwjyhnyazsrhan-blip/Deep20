import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  browserPopupRedirectResolver,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import firebaseAppletConfig from '../firebase-applet-config.json';

export const firebaseConfig = {
  ...firebaseAppletConfig,
  recaptchaSiteKey: firebaseAppletConfig.recaptchaSiteKey || '',
};

// Initialize Firebase App only once (Auth identity only — database & notifications are 100% Supabase)
export const app = initializeApp(firebaseConfig);

// Initialize Firebase Analytics when supported in the browser
export let analytics: Analytics | null = null;
if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics not supported in current environment
    });
}

// Initialize Firebase Auth strictly once with durable persistent storage
// (IndexedDB first, falling back to localStorage, then sessionStorage)
// AND browserPopupRedirectResolver so Google signInWithPopup works reliably.
let initializedAuth: Auth;
try {
  initializedAuth = initializeAuth(app, {
    persistence: [
      indexedDBLocalPersistence,
      browserLocalPersistence,
      browserSessionPersistence,
    ],
    popupRedirectResolver: browserPopupRedirectResolver,
  });
} catch {
  // Already initialized (e.g., hot reload) — reuse existing instance
  initializedAuth = getAuth(app);
}
export const auth: Auth = initializedAuth;

/**
 * Ensures Firebase Auth persistence matches the user's "Remember Me" choice.
 * When rememberMe is true (default), prefers IndexedDB with localStorage fallback
 * so the login session survives closing/reopening the browser, PWA, or WebView.
 */
export async function ensureAuthPersistence(rememberMe: boolean = true): Promise<void> {
  if (!rememberMe) {
    try {
      await setPersistence(auth, browserSessionPersistence);
    } catch {}
    return;
  }
  try {
    await setPersistence(auth, indexedDBLocalPersistence);
  } catch {
    try {
      await setPersistence(auth, browserLocalPersistence);
    } catch {}
  }
}
