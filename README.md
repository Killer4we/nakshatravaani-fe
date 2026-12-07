# Nakshatra Vani — Frontend

Next.js (App Router) frontend for Nakshatra Vani. Dark, gold-accented astrology
dashboard — responsive from mobile up to desktop/laptop.

## Getting started

```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_BASE_URL once the backend is reachable
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts: `npm run build`, `npm run lint`, `npm run format` / `format:check`.

## Project structure

```
src/
  app/                  Routes (App Router). app/page.tsx is the home page.
  components/
    ui/                 Generic, app-agnostic building blocks (Button, Rail, IconTile, ...).
    layout/             App shell: Sidebar (desktop nav), BottomNav (mobile nav),
                         Header, DesktopTopBar, AppShell (wires them together).
    home/               Home-page-specific sections (CelestialHighlights, DailyHoroscope, ...).
  lib/
    api/                Fetch wrapper (client.ts), base URL config (config.ts),
                         and endpoint path constants (endpoints.ts) — fill in
                         endpoints.ts once the backend contract is shared.
    utils.ts            `cn()` class-merging helper.
  types/                Domain types (shape of data each section expects).
  data/mock/            Placeholder data matching the types above, used until
                         real API calls replace it. Swap it out section by
                         section without touching component code.
  contexts/
    AuthContext.tsx     Client auth state (current user, sign in/out) — see Authentication below.
  components/auth/      GoogleSignInButton, UserMenu (sign-in/sign-out UI).
  lib/
    firebase/           Firebase client SDK (client.ts) and Admin SDK (admin.ts, server-only).
    auth/               Session-cookie constants and `getCurrentUser()` (server-only).
  app/
    login/              /login route.
    api/auth/session/   Route Handler that exchanges a Firebase ID token for a session cookie.
  proxy.ts              Edge-level optimistic redirects for protected routes (see Authentication).
```

### Adding a new page

Each page is a route under `src/app/<route>/page.tsx`, wrapped in `<AppShell>`
for the shared sidebar/bottom-nav/header chrome. Page-specific sections live
in `components/<page-name>/`, following the pattern used by `components/home/`.

### Wiring up the real API

1. Add the route's path to `lib/api/endpoints.ts`.
2. Call it with `apiClient.get/post/...` from `lib/api/client.ts` (reads
   `NEXT_PUBLIC_API_BASE_URL` from env).
3. Replace the corresponding mock import from `data/mock/` with the live call.

Component code is written against the types in `src/types/`, not the mock
data directly, so swapping the data source shouldn't require touching the
components themselves.

## Responsive layout notes

- `<AppShell>` renders a mobile header + bottom tab bar under `lg`, and
  switches to a fixed left sidebar + top bar at `lg` and above.
- The home page's two-column desktop layout (main content + sticky promo
  card) is implemented directly in `app/page.tsx`; it collapses to a single
  column on mobile/tablet.
- `components/ui/Rail.tsx` is a shared horizontal scroll-snap carousel (with
  dot pagination) used for both the Celestial Highlights hero and the Sacred
  Services row — it naturally shows more cards per view as the screen widens.

## Authentication (Firebase, Sign in with Google)

### How it works

Firebase's client SDK only ever runs in the browser. For a Next.js app that
renders on the server, the standard (and most secure) pattern is a
**session cookie**, not storing the Firebase ID token in `localStorage`:

1. User clicks **Continue with Google** → `signInWithPopup` (client SDK)
   signs them into Firebase and returns a short-lived ID token.
2. The client POSTs that ID token to `POST /api/auth/session`, a Route
   Handler running the **Admin SDK**. It verifies the token and mints a
   long-lived **session cookie** (`createSessionCookie`), set `httpOnly`,
   `secure` (in production) and `sameSite=lax`. The token itself never
   touches `localStorage` or client JS after this point.
3. Server Components call `getCurrentUser()` (`src/lib/auth/session.ts`),
   which reads that cookie and verifies it with the Admin SDK — this is the
   authoritative "is this request authenticated" check.
4. `src/proxy.ts` (Next's Edge middleware convention, renamed to `proxy.ts`
   in Next 16) only checks whether the cookie is *present*, to redirect
   unauthenticated visitors away from protected routes before any page code
   runs. It can't do real verification — the Admin SDK needs the Node.js
   runtime, not Edge — so `getCurrentUser()` remains the real gate.
5. Sign-out calls Firebase's client `signOut()` and `DELETE /api/auth/session`
   to clear the cookie.

**Everything degrades gracefully without a Firebase project.** `firebaseConfig`
and the Admin SDK never throw at import time if env vars are missing —
`isFirebaseConfigured` / `FirebaseAdminNotConfiguredError` let the rest of the
app (including the home page) keep working, and the Google button just shows
"Firebase isn't configured yet" instead of crashing. This is what makes it
safe to finish the Firebase Console setup *after* shipping this code.

**Known limitation to test around:** Google blocks OAuth popups inside
embedded webviews (VS Code's Simple Browser, Electron webviews, in-app
browsers) with a `disallowed_useragent` error. Test the actual sign-in flow
in a real browser tab (Chrome/Edge/Firefox), not an embedded preview pane.

### Firebase Console setup (do this yourself)

1. **Create a project** at [console.firebase.google.com](https://console.firebase.google.com) (or reuse an existing one).
2. **Register a Web app**: Project settings (gear icon) → General → "Your apps" → Web (`</>`) icon → give it a nickname. Copy the `firebaseConfig` values shown — they map directly to the `NEXT_PUBLIC_FIREBASE_*` vars in `.env.example`.
3. **Enable Google sign-in**: Build → Authentication → Sign-in method → enable **Google** → pick a project support email → Save.
4. **Add authorized domains**: Authentication → Settings → Authorized domains. `localhost` is there by default; add your production domain (and any preview/staging domain, e.g. `*.vercel.app` entries if you use Vercel preview deployments) once you have one — Google Sign-In fails silently otherwise.
5. **Generate a service account key** (for the Admin SDK): Project settings → Service accounts → "Generate new private key". This downloads a JSON file — map its `project_id`, `client_email`, and `private_key` fields to `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` in `.env.local`. **Never commit this JSON file or its contents** — `.env*` is already gitignored.
6. **Fill in `.env.local`** (`cp .env.example .env.local` if you haven't) with everything from steps 2 and 5.
7. **Set the same env vars in your hosting provider** (Vercel/etc.) for production and preview environments — `.env.local` only applies locally. Double-check `FIREBASE_PRIVATE_KEY` is pasted as a single value with its `\n` sequences intact (most dashboards preserve this; if yours strips newlines, base64-encode the key and decode it in `admin.ts` instead).
8. **Run it**: `npm run dev`, open `http://localhost:3000/login`, click "Continue with Google". On success you're redirected to `/` and the sidebar/header show your Google avatar and name with a sign-out control.

That's the whole setup — no other Firebase product (Firestore, Hosting, etc.) is used here, just Authentication.
