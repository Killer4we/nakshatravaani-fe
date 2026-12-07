import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { firebaseConfig, isFirebaseConfigured } from "./config";

/**
 * `auth` is `null` until real Firebase credentials are provided. Consumers
 * (AuthContext) must handle that case instead of assuming it's always set —
 * see `isFirebaseConfigured` usage there.
 */
let app: FirebaseApp | null = null;
let auth: Auth | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApps()[0]! : initializeApp(firebaseConfig);
  auth = getAuth(app);
}

export { app as firebaseApp, auth };
