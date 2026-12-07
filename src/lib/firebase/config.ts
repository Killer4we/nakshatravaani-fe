/**
 * Reads NEXT_PUBLIC_FIREBASE_* at build time. Deliberately does NOT throw if
 * they're missing — the app must keep working (as an unauthenticated app)
 * before a real Firebase project exists. `isFirebaseConfigured` is the flag
 * everything else checks before touching `firebaseConfig`.
 */
const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

export const isFirebaseConfigured = Boolean(
  apiKey && authDomain && projectId && storageBucket && messagingSenderId && appId,
);

export const firebaseConfig = {
  apiKey: apiKey ?? "",
  authDomain: authDomain ?? "",
  projectId: projectId ?? "",
  storageBucket: storageBucket ?? "",
  messagingSenderId: messagingSenderId ?? "",
  appId: appId ?? "",
};
