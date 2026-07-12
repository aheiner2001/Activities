# Activity Groups

React + Firebase app for shared activity lists, multi-slot spinning, and lightweight group events.

## Setup

1. Copy `.env.example` to `.env` and fill in your Firebase web config (project `sandbox-ed1e2` or your own).
2. In Firebase Console:
   - Enable **Email/Password** and **Google** auth
   - Create a **Firestore** database
   - Add `localhost` (and later your GitHub Pages URL) to Authorized domains
3. Install and run:

```bash
npm install
npm run dev
```

4. Deploy Firestore rules (requires Firebase CLI login):

```bash
npx firebase-tools use sandbox-ed1e2
npx firebase-tools deploy --only firestore:rules
```

## Scripts

- `npm run dev` — local app
- `npm test` — unit tests
- `npm run build` — production build
- `npm run deploy` — build and publish to GitHub Pages (`gh-pages` branch)

## GitHub Pages

`vite.config.ts` sets `base: '/Activities/'`. If your repo name differs, change `base` and `public/404.html` to match.

Deploy is handled by GitHub Actions (`.github/workflows/deploy.yml`) on push to `main`.

Set these repository secrets (Settings → Secrets and variables → Actions):

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

Also enable **Pages** → Source: **GitHub Actions**.

Manual alternative:

```bash
npm install -D gh-pages
npm run deploy
```
