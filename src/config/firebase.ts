/**
 * Firebase configuration.
 *
 * Every value comes from .env only (keys listed in .env.example). There is
 * no built-in fallback: each lab's build must point at its own Firebase
 * project. vite.config.ts stops `npm run dev` and `npm run build` with
 * "Missing in .env: ..." when a required key is missing or empty.
 *
 * Firebase web SDK config is intentionally client-side and public — it is
 * embedded in every web app built with Firebase and visible in the browser.
 * Security is enforced by Firebase Security Rules (and optionally App Check),
 * not by hiding this config.
 * See: https://firebase.google.com/docs/projects/api-keys#api-keys-for-firebase
 *
 * measurementId and databaseURL are optional: they are included only when
 * set in .env.
 */
export const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
  ...(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
    ? { measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID }
    : {}),
  ...(import.meta.env.VITE_FIREBASE_DATABASE_URL
    ? { databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL }
    : {}),
};
