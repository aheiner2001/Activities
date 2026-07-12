# Activity Groups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Vite + React SPA where signed-in users create/join groups by code, manage categorized lists, multi-slot spin for picks, and create lightweight “I’m in” events — data in Firebase, site on GitHub Pages.

**Architecture:** Client-only React app talks to Firebase Auth + Firestore. Pure helpers (`joinCode`, `spin`) are unit-tested. Screens subscribe to Firestore for live list/event updates. No custom backend; security via Firestore rules.

**Tech Stack:** Vite 6, React 19, TypeScript, React Router 7, Firebase JS SDK 11, Vitest, GitHub Pages (`gh-pages` or Actions), CSS variables (no UI kit).

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-12-activity-groups-design.md`
- Firebase project already exists: `sandbox-ed1e2` (use env vars, never commit `.env`)
- Join codes: 6 characters, uppercase letters + digits, unique
- Default categories on group create: Activities, Food, Places
- List edit/delete: item creator or group owner only
- Category remove blocked while category still has items
- Events keep their own `title` if linked item is deleted
- UI: sharp edges (border-radius 0), simple limited palette, minimal chrome
- v1: no spin history, notifications, or rich profiles
- Auth: email/password + Google; all app routes require auth except `/login`
- Hosting: GitHub Pages with SPA fallback (`404.html` → `index.html`)

---

## File structure

```
package.json
vite.config.ts
vitest.config.ts
tsconfig.json
tsconfig.app.json
index.html
.env.example
.gitignore
firestore.rules
firestore.indexes.json
firebase.json                    # optional; for deploying rules via CLI
public/404.html                  # GitHub Pages SPA fallback
src/main.tsx
src/App.tsx
src/vite-env.d.ts
src/styles/global.css
src/lib/firebase.ts              # initializeApp, auth, db
src/lib/joinCode.ts              # generateJoinCode()
src/lib/spin.ts                  # spinCategories()
src/types/models.ts              # Group, Item, Event, Category, Member
src/context/AuthContext.tsx
src/hooks/useAuth.ts
src/components/ProtectedRoute.tsx
src/components/ErrorBanner.tsx
src/pages/LoginPage.tsx
src/pages/DashboardPage.tsx
src/pages/group/GroupLayout.tsx
src/pages/group/ListsPage.tsx
src/pages/group/SpinPage.tsx
src/pages/group/EventsPage.tsx
src/services/users.ts
src/services/groups.ts
src/services/items.ts
src/services/events.ts
src/lib/joinCode.test.ts
src/lib/spin.test.ts
```

---

### Task 1: Scaffold Vite React TypeScript + Vitest

**Files:**
- Create: project root via Vite template (all scaffold files above except app feature files)
- Create: `.gitignore`, `.env.example`, `src/styles/global.css` (minimal tokens)
- Test: `npm test` runs Vitest (even with zero tests initially OK after config)

**Interfaces:**
- Consumes: none
- Produces: runnable `npm run dev`, `npm test`, `npm run build`; path alias optional (use relative imports)

- [ ] **Step 1: Scaffold the app**

```bash
cd /Users/aaronheiner/Documents/Sandbox/Activities
npm create vite@latest . -- --template react-ts
```

If the directory is not empty, create in a temp folder and move files, or manually add the Vite React-TS files. Prefer non-destructive merge: keep `docs/`, `AGENTS.md`, and do not overwrite the design/plan docs.

Install deps:

```bash
npm install
npm install react-router-dom firebase
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

- [ ] **Step 2: Configure Vitest in `vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/Activities/', // match GitHub repo name; adjust if repo renamed
  test: {
    environment: 'jsdom',
    globals: true,
  },
})
```

Add to `package.json` scripts:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 3: Add `.gitignore` entries**

Ensure present:

```
node_modules
dist
.env
.env.local
.DS_Store
```

- [ ] **Step 4: Add `.env.example`**

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

- [ ] **Step 5: Add base styles in `src/styles/global.css`**

```css
:root {
  --bg: #f5f5f0;
  --fg: #111111;
  --accent: #1a5f4a;
  --border: #111111;
  --danger: #8b1e1e;
  --muted: #555555;
  --font: "IBM Plex Sans", "Helvetica Neue", sans-serif;
}

* { box-sizing: border-box; }

html, body, #root {
  margin: 0;
  min-height: 100%;
  font-family: var(--font);
  background: var(--bg);
  color: var(--fg);
}

button, input, select, textarea {
  border-radius: 0;
  border: 1px solid var(--border);
  font: inherit;
  background: #fff;
  color: var(--fg);
}

button {
  background: var(--accent);
  color: #fff;
  border-color: var(--accent);
  padding: 0.5rem 1rem;
  cursor: pointer;
}

button.secondary {
  background: #fff;
  color: var(--fg);
  border-color: var(--border);
}

a { color: var(--accent); }
```

Import it from `src/main.tsx`.

- [ ] **Step 6: Verify scaffold**

```bash
npm run build
npm test
```

Expected: build succeeds; tests exit 0 (no tests yet is OK).

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite React TypeScript app with Vitest"
```

---

### Task 2: Join code + spin pure helpers (TDD)

**Files:**
- Create: `src/lib/joinCode.ts`, `src/lib/joinCode.test.ts`
- Create: `src/lib/spin.ts`, `src/lib/spin.test.ts`
- Create: `src/types/models.ts` (Category + Item shapes used by spin)

**Interfaces:**
- Consumes: none
- Produces:
  - `generateJoinCode(length?: number): string` — default length 6, charset `A-Z0-9`
  - `spinCategories(input: SpinInput): SpinSuccess | SpinEmptyError`
  - Types: `Category`, `ListItem`, `SpinInput`, `SpinResult`, `SpinSuccess`, `SpinEmptyError`

- [ ] **Step 1: Write failing joinCode tests**

`src/lib/joinCode.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { generateJoinCode } from './joinCode'

describe('generateJoinCode', () => {
  it('returns length 6 by default', () => {
    expect(generateJoinCode()).toHaveLength(6)
  })

  it('uses only uppercase letters and digits', () => {
    const code = generateJoinCode(20)
    expect(code).toMatch(/^[A-Z0-9]+$/)
  })

  it('respects custom length', () => {
    expect(generateJoinCode(8)).toHaveLength(8)
  })
})
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
npm test -- src/lib/joinCode.test.ts
```

Expected: FAIL — cannot find module `./joinCode` or `generateJoinCode` undefined.

- [ ] **Step 3: Implement `generateJoinCode`**

`src/lib/joinCode.ts`:

```ts
const CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export function generateJoinCode(length = 6): string {
  let out = ''
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  for (let i = 0; i < length; i++) {
    out += CHARSET[bytes[i]! % CHARSET.length]
  }
  return out
}
```

- [ ] **Step 4: Run joinCode tests — expect PASS**

```bash
npm test -- src/lib/joinCode.test.ts
```

- [ ] **Step 5: Add shared types used by spin**

`src/types/models.ts`:

```ts
export type Category = { id: string; name: string }

export type ListItem = {
  id: string
  name: string
  note?: string
  categoryId: string
  createdBy: string
  createdAt: number
}

export type SpinInput = {
  categories: Category[]
  selectedCategoryIds: string[]
  items: ListItem[]
  random?: () => number // inject for tests; default Math.random
}

export type SpinResult = { categoryId: string; categoryName: string; item: ListItem }

export type SpinSuccess = { ok: true; results: SpinResult[] }
export type SpinEmptyError = { ok: false; emptyCategoryIds: string[]; emptyCategoryNames: string[] }
```

- [ ] **Step 6: Write failing spin tests**

`src/lib/spin.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { spinCategories } from './spin'
import type { Category, ListItem } from '../types/models'

const categories: Category[] = [
  { id: 'c1', name: 'Activities' },
  { id: 'c2', name: 'Food' },
  { id: 'c3', name: 'Places' },
]

const items: ListItem[] = [
  { id: 'i1', name: 'Hike', categoryId: 'c1', createdBy: 'u', createdAt: 1 },
  { id: 'i2', name: 'Bike', categoryId: 'c1', createdBy: 'u', createdAt: 1 },
  { id: 'i3', name: 'Tacos', categoryId: 'c2', createdBy: 'u', createdAt: 1 },
]

describe('spinCategories', () => {
  it('returns one result per selected category', () => {
    const result = spinCategories({
      categories,
      selectedCategoryIds: ['c1', 'c2'],
      items,
      random: () => 0,
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.results).toHaveLength(2)
      expect(result.results[0]!.item.name).toBe('Hike')
      expect(result.results[1]!.item.name).toBe('Tacos')
    }
  })

  it('fails when a selected category has no items', () => {
    const result = spinCategories({
      categories,
      selectedCategoryIds: ['c1', 'c3'],
      items,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.emptyCategoryIds).toEqual(['c3'])
      expect(result.emptyCategoryNames).toEqual(['Places'])
    }
  })

  it('ignores unselected categories even if empty', () => {
    const result = spinCategories({
      categories,
      selectedCategoryIds: ['c2'],
      items,
      random: () => 0,
    })
    expect(result.ok).toBe(true)
  })
})
```

- [ ] **Step 7: Run spin tests — expect FAIL**

```bash
npm test -- src/lib/spin.test.ts
```

- [ ] **Step 8: Implement `spinCategories`**

`src/lib/spin.ts`:

```ts
import type { SpinInput, SpinSuccess, SpinEmptyError, ListItem } from '../types/models'

export function spinCategories(
  input: SpinInput,
): SpinSuccess | SpinEmptyError {
  const random = input.random ?? Math.random
  const emptyCategoryIds: string[] = []
  const emptyCategoryNames: string[] = []
  const pools = new Map<string, ListItem[]>()

  for (const id of input.selectedCategoryIds) {
    const cat = input.categories.find((c) => c.id === id)
    if (!cat) continue
    const pool = input.items.filter((i) => i.categoryId === id)
    pools.set(id, pool)
    if (pool.length === 0) {
      emptyCategoryIds.push(id)
      emptyCategoryNames.push(cat.name)
    }
  }

  if (emptyCategoryIds.length > 0) {
    return { ok: false, emptyCategoryIds, emptyCategoryNames }
  }

  const results = input.selectedCategoryIds.flatMap((id) => {
    const cat = input.categories.find((c) => c.id === id)
    const pool = pools.get(id) ?? []
    if (!cat || pool.length === 0) return []
    const index = Math.floor(random() * pool.length)
    return [{ categoryId: id, categoryName: cat.name, item: pool[index]! }]
  })

  return { ok: true, results }
}
```

- [ ] **Step 9: Run all helper tests — expect PASS**

```bash
npm test -- src/lib/joinCode.test.ts src/lib/spin.test.ts
```

- [ ] **Step 10: Commit**

```bash
git add src/lib/joinCode.ts src/lib/joinCode.test.ts src/lib/spin.ts src/lib/spin.test.ts src/types/models.ts
git commit -m "feat: add join code and multi-slot spin helpers"
```

---

### Task 3: Firebase client + remaining model types

**Files:**
- Create: `src/lib/firebase.ts`, `src/vite-env.d.ts`
- Modify: `src/types/models.ts` (Group, Member, GroupEvent, UserProfile)
- Create: local `.env` (gitignored) from the existing Firebase web config

**Interfaces:**
- Consumes: `VITE_FIREBASE_*` env vars
- Produces: `auth`, `db` exports; full model types

- [ ] **Step 1: Extend `src/types/models.ts`**

Add:

```ts
export type MemberRole = 'owner' | 'member'

export type UserProfile = {
  displayName: string
  email: string
  createdAt: number
}

export type Group = {
  id: string
  name: string
  joinCode: string
  ownerId: string
  categories: Category[]
  createdAt: number
}

export type Member = {
  uid: string
  role: MemberRole
  joinedAt: number
}

export type GroupEvent = {
  id: string
  title: string
  itemId?: string
  dateTime: number
  note?: string
  createdBy: string
  going: Record<string, true>
  createdAt: number
}
```

- [ ] **Step 2: Add `src/vite-env.d.ts`**

```ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY: string
  readonly VITE_FIREBASE_AUTH_DOMAIN: string
  readonly VITE_FIREBASE_PROJECT_ID: string
  readonly VITE_FIREBASE_STORAGE_BUCKET: string
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID: string
  readonly VITE_FIREBASE_APP_ID: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
```

- [ ] **Step 3: Create `src/lib/firebase.ts`**

```ts
import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
export const googleProvider = new GoogleAuthProvider()
```

- [ ] **Step 4: Create `.env` locally (do not commit)**

Copy values from the existing `firebase` scratch file into `.env` as `VITE_FIREBASE_*`. Delete or leave untracked the scratch `firebase` file (do not commit secrets as source).

Enable in Firebase Console for project `sandbox-ed1e2`:
- Authentication → Email/Password + Google
- Firestore Database (create if missing, production mode; rules deployed in Task 12)

- [ ] **Step 5: Commit (no `.env`)**

```bash
git add src/lib/firebase.ts src/vite-env.d.ts src/types/models.ts .env.example
git commit -m "feat: add Firebase client init and domain types"
```

---

### Task 4: Auth context + Login page

**Files:**
- Create: `src/context/AuthContext.tsx`, `src/hooks/useAuth.ts`, `src/services/users.ts`
- Create: `src/pages/LoginPage.tsx`, `src/components/ProtectedRoute.tsx`, `src/components/ErrorBanner.tsx`
- Modify: `src/App.tsx`, `src/main.tsx`

**Interfaces:**
- Consumes: `auth`, `googleProvider`, `db`
- Produces:
  - `useAuth(): { user, profile, loading, error, signInEmail, signUpEmail, signInGoogle, signOut }`
  - `ensureUserProfile(user: User): Promise<void>`
  - `ProtectedRoute` redirects to `/login` when logged out

- [ ] **Step 1: Implement `src/services/users.ts`**

```ts
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import type { User } from 'firebase/auth'
import { db } from '../lib/firebase'

export async function ensureUserProfile(user: User): Promise<void> {
  const ref = doc(db, 'users', user.uid)
  const snap = await getDoc(ref)
  if (snap.exists()) return
  await setDoc(ref, {
    displayName: user.displayName ?? user.email?.split('@')[0] ?? 'User',
    email: user.email ?? '',
    createdAt: serverTimestamp(),
  })
}
```

- [ ] **Step 2: Implement AuthContext**

`src/context/AuthContext.tsx` — provide:

```ts
// Shape (implement fully in file):
type AuthContextValue = {
  user: User | null
  loading: boolean
  error: string | null
  clearError: () => void
  signInEmail: (email: string, password: string) => Promise<void>
  signUpEmail: (email: string, password: string, displayName: string) => Promise<void>
  signInGoogle: () => Promise<void>
  signOutUser: () => Promise<void>
}
```

Use `onAuthStateChanged`; after any successful sign-in/up call `ensureUserProfile`. Map Firebase errors to short strings (invalid credentials, email in use, etc.).

`src/hooks/useAuth.ts`:

```ts
import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext'

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
```

- [ ] **Step 3: `ErrorBanner` + `ProtectedRoute`**

```tsx
// ErrorBanner.tsx
export function ErrorBanner({ message, onClose }: { message: string; onClose?: () => void }) {
  if (!message) return null
  return (
    <div role="alert" style={{ border: '1px solid var(--danger)', color: 'var(--danger)', padding: '0.75rem', marginBottom: '1rem' }}>
      {message}
      {onClose ? <button type="button" className="secondary" onClick={onClose}>Dismiss</button> : null}
    </div>
  )
}
```

```tsx
// ProtectedRoute.tsx
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export function ProtectedRoute() {
  const { user, loading } = useAuth()
  if (loading) return <p>Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}
```

- [ ] **Step 4: Login page**

`src/pages/LoginPage.tsx`:
- Toggle between Sign in / Sign up
- Fields: email, password; sign-up also displayName
- Buttons: email submit + “Continue with Google”
- On success: `navigate('/')`
- If already signed in: redirect to `/`
- Show `ErrorBanner` from `useAuth().error`

- [ ] **Step 5: Wire routes in `App.tsx`**

```tsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { LoginPage } from './pages/LoginPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<p>Dashboard placeholder</p>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
```

Wrap with `AuthProvider` in `App` (as above). Update `main.tsx` to render `<App />`.

- [ ] **Step 6: Manual verify**

```bash
npm run dev
```

Expected: can sign up with email, land on placeholder; refresh stays logged in; sign out path works once you add a temporary sign-out button OR test via console. Google sign-in works if authorized domain includes `localhost`.

- [ ] **Step 7: Commit**

```bash
git add src/context src/hooks src/services/users.ts src/pages/LoginPage.tsx src/components src/App.tsx src/main.tsx
git commit -m "feat: add Firebase auth, login page, and protected routes"
```

---

### Task 5: Groups service + Dashboard

**Files:**
- Create: `src/services/groups.ts`, `src/pages/DashboardPage.tsx`
- Modify: `src/App.tsx` (replace dashboard placeholder)
- Modify: `src/types/models.ts` if needed

**Interfaces:**
- Consumes: `generateJoinCode`, `db`, `auth.currentUser`
- Produces:
  - `createGroup(name: string, ownerId: string): Promise<Group>`
  - `joinGroupByCode(code: string, uid: string): Promise<Group>` — throws/returns typed error for not found
  - `subscribeUserGroups(uid: string, cb: (groups: Group[]) => void): Unsubscribe`
  - Default categories: three entries with ids from `crypto.randomUUID()` (or `id: 'activities'|'food'|'places'` for stability — **use stable ids** `activities`, `food`, `places` for defaults)

- [ ] **Step 1: Implement `src/services/groups.ts`**

Behavior requirements (implement with Firestore):

```ts
export const DEFAULT_CATEGORIES = [
  { id: 'activities', name: 'Activities' },
  { id: 'food', name: 'Food' },
  { id: 'places', name: 'Places' },
]

export async function createGroup(name: string, ownerId: string): Promise<Group>
// - generate join code; retry up to 5 times if query finds existing code
// - write groups/{id} with name, joinCode, ownerId, categories: DEFAULT_CATEGORIES, createdAt
// - write groups/{id}/members/{ownerId} { role: 'owner', joinedAt }

export async function joinGroupByCode(rawCode: string, uid: string): Promise<Group>
// - normalize: trim + toUpperCase
// - query groups where joinCode == code limit 1
// - if none: throw new Error('Group not found')
// - if members/{uid} exists: return group (idempotent)
// - else set members/{uid} { role: 'member', joinedAt }

export function subscribeUserGroups(uid: string, cb: (groups: Group[]) => void): Unsubscribe
// Practical approach for v1:
// 1) collectionGroup or: get all memberships via collectionGroup('members') where documentId == uid
//    OR store `memberIds` on group (simpler rules later).
// Chosen approach: collectionGroup query on `members` with FieldPath.documentId() == uid
// requires index; alternative simpler approach for v1:
// Keep `users/{uid}/groupIds/{groupId}` mirror written on create/join, then fetch each group doc.
```

**Chosen v1 membership index (implement this):** on create and join, also `setDoc(doc(db,'users',uid,'groupIds',groupId), { joinedAt })`. `subscribeUserGroups` listens to `users/{uid}/groupIds` and fetches/listens to each group document.

```ts
export async function addUserGroupLink(uid: string, groupId: string): Promise<void>
```

Call from `createGroup` and `joinGroupByCode`.

- [ ] **Step 2: Build `DashboardPage`**

- Header: app name (e.g. “Activity Groups”), sign out button
- List joined groups: name + join code; click → `/group/:groupId`
- Form: Create group (name) → calls `createGroup` → navigate to group
- Form: Join (code) → `joinGroupByCode`; on “Group not found” show ErrorBanner; on success navigate to group
- Show ErrorBanner for Firestore failures

- [ ] **Step 3: Route `/` → `DashboardPage`**

- [ ] **Step 4: Manual verify**

Create group as user A, copy code, sign in as user B (or second browser profile), join — both see group on dashboard.

- [ ] **Step 5: Commit**

```bash
git add src/services/groups.ts src/pages/DashboardPage.tsx src/App.tsx
git commit -m "feat: create and join groups from dashboard"
```

---

### Task 6: Group layout + Lists page

**Files:**
- Create: `src/pages/group/GroupLayout.tsx`, `src/pages/group/ListsPage.tsx`, `src/services/items.ts`
- Modify: `src/App.tsx` routes: `/group/:groupId`, `/group/:groupId/spin`, `/group/:groupId/events`
- Extend: `src/services/groups.ts` with `subscribeGroup`, `getMemberRole`, `updateCategories`

**Interfaces:**
- Consumes: Group, ListItem types; auth uid
- Produces:
  - `subscribeGroup(groupId, cb): Unsubscribe`
  - `subscribeItems(groupId, cb): Unsubscribe`
  - `addItem(groupId, { name, note?, categoryId, createdBy })`
  - `updateItem(groupId, itemId, patch)` / `deleteItem(groupId, itemId)`
  - `canEditItem(item, uid, ownerId): boolean`
  - `updateCategories(groupId, categories)` — owner only (enforce in UI + rules)

- [ ] **Step 1: Items service**

`src/services/items.ts` — Firestore paths `groups/{groupId}/items/{itemId}`. Use `onSnapshot` for subscribe. Timestamps: `Date.now()` or `serverTimestamp()` mapped to number on read.

```ts
export function canEditItem(
  item: { createdBy: string },
  uid: string,
  ownerId: string,
): boolean {
  return item.createdBy === uid || uid === ownerId
}
```

- [ ] **Step 2: GroupLayout**

- Load group via `subscribeGroup`; if missing or user not in `users/{uid}/groupIds`, show “Not a member” + link home
- Nav links: Lists | Spin | Events | Back to dashboard
- Show group name + join code
- `<Outlet context={{ group, uid }} />`

- [ ] **Step 3: ListsPage**

- For each category: heading + items
- Add item form: name, optional note, category select
- Edit/delete controls only if `canEditItem`
- Owner section: add category (name), rename, remove
  - Remove: if any item has that `categoryId`, show error “Move or delete items first” and do not call update
  - Else `updateCategories` with filtered array

- [ ] **Step 4: Wire routes**

```tsx
<Route path="/group/:groupId" element={<GroupLayout />}>
  <Route index element={<ListsPage />} />
  <Route path="spin" element={<SpinPage />} /> {/* placeholder until Task 7 */}
  <Route path="events" element={<EventsPage />} /> {/* placeholder until Task 8 */}
</Route>
```

Temporary placeholders OK for Spin/Events pages for one commit, or stub components returning `<p>Coming soon</p>`.

- [ ] **Step 5: Manual verify**

Two members add items; only creator/owner can delete others’ items; owner adds a category; cannot delete “Activities” while it has items.

- [ ] **Step 6: Commit**

```bash
git add src/pages/group src/services/items.ts src/services/groups.ts src/App.tsx
git commit -m "feat: group lists and owner category management"
```

---

### Task 7: Spin page UI

**Files:**
- Create: `src/pages/group/SpinPage.tsx` (replace stub)
- Consumes: `spinCategories` from `src/lib/spin.ts`, live items + categories from group context

**Interfaces:**
- Consumes: `spinCategories(input) → SpinSuccess | SpinEmptyError`
- Produces: interactive multi-slot spin UI

- [ ] **Step 1: Implement SpinPage**

- Checkbox (or toggle) per category; default all selected that have ≥1 item (or all selected)
- Button “Spin”
- On click: call `spinCategories`; if `ok: false`, show ErrorBanner listing `emptyCategoryNames.join(', ')`
- If ok: show results as flat list — **Category: Item name** (and note if present)
- Sharp-edge layout; optional simple CSS animation on results container (opacity/translate) — keep minimal

- [ ] **Step 2: Manual verify**

Empty category selected → blocked message. Two categories with items → two results.

- [ ] **Step 3: Re-run unit tests**

```bash
npm test -- src/lib/spin.test.ts
```

Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add src/pages/group/SpinPage.tsx
git commit -m "feat: multi-slot activity spinner UI"
```

---

### Task 8: Events page

**Files:**
- Create: `src/services/events.ts`, implement `src/pages/group/EventsPage.tsx`
- Types already have `GroupEvent`

**Interfaces:**
- Produces:
  - `subscribeEvents(groupId, cb): Unsubscribe`
  - `createEvent(groupId, data): Promise<void>`
  - `setGoing(groupId, eventId, uid, going: boolean): Promise<void>`

- [ ] **Step 1: Events service**

```ts
// createEvent fields:
// title: string (required — if user picked a list item, set title from item.name and itemId)
// itemId?: string
// dateTime: number (from datetime-local input)
// note?: string
// createdBy: uid
// going: { [uid]: true } // creator auto-joined
// createdAt: serverTimestamp/number
```

`setGoing` uses `updateDoc` with `going.uid` set or `deleteField()`.

- [ ] **Step 2: EventsPage UI**

- List upcoming events sorted by `dateTime` ascending (filter `dateTime >= startOfToday` optional; show all sorted if simpler)
- Each row: title, date/time, note, “I’m in” toggle/button, count of `Object.keys(going).length` is OK as display-only (not a full RSVP system)
- Create form: select existing item OR free-title text; datetime-local; optional note
- When selecting item, set title from item name at create time (persist title string)

- [ ] **Step 3: Manual verify**

Create event from item; delete item on Lists page; event still shows title. Second user can tap I’m in.

- [ ] **Step 4: Commit**

```bash
git add src/services/events.ts src/pages/group/EventsPage.tsx
git commit -m "feat: lightweight group events with I'm in"
```

---

### Task 9: Firestore security rules + indexes

**Files:**
- Create: `firestore.rules`, `firestore.indexes.json`, `firebase.json`
- Document manual deploy steps in plan commit message / short `docs/firebase-setup.md` only if needed — prefer comments at top of `firestore.rules`

**Interfaces:**
- Rules must match spec security intent + `users/{uid}/groupIds` helper collection

- [ ] **Step 1: Write `firestore.rules`**

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    function isSelf(uid) { return signedIn() && request.auth.uid == uid; }
    function memberDoc(groupId) {
      return get(/databases/$(database)/documents/groups/$(groupId)/members/$(request.auth.uid));
    }
    function isMember(groupId) {
      return signedIn() && memberDoc(groupId).exists();
    }
    function isOwner(groupId) {
      return isMember(groupId) && memberDoc(groupId).data.role == 'owner';
    }

    match /users/{uid} {
      allow read: if isSelf(uid);
      allow create, update: if isSelf(uid);
      match /groupIds/{groupId} {
        allow read, write: if isSelf(uid);
      }
    }

    match /groups/{groupId} {
      allow create: if signedIn()
        && request.resource.data.ownerId == request.auth.uid
        && request.resource.data.keys().hasAll(['name','joinCode','ownerId','categories','createdAt']);
      // Allow read if member OR during join lookup by code (authenticated).
      // Join query requires list; restrict fields in practice via app.
      allow read: if signedIn();
      allow update: if isOwner(groupId); // categories etc.
      allow delete: if false;

      match /members/{uid} {
        allow read: if isMember(groupId) || isSelf(uid);
        allow create: if signedIn() && isSelf(uid)
          && (request.resource.data.role == 'member'
              || (request.resource.data.role == 'owner' && request.auth.uid == get(/databases/$(database)/documents/groups/$(groupId)).data.ownerId));
        allow update, delete: if false;
      }

      match /items/{itemId} {
        allow read: if isMember(groupId);
        allow create: if isMember(groupId)
          && request.resource.data.createdBy == request.auth.uid;
        allow update, delete: if isMember(groupId) &&
          (resource.data.createdBy == request.auth.uid || isOwner(groupId));
      }

      match /events/{eventId} {
        allow read: if isMember(groupId);
        allow create: if isMember(groupId)
          && request.resource.data.createdBy == request.auth.uid;
        allow update: if isMember(groupId)
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['going']);
        allow delete: if isOwner(groupId) || resource.data.createdBy == request.auth.uid;
      }
    }
  }
}
```

Tighten join `allow read` later if needed; v1 accepts authenticated group reads for join-by-code queries.

- [ ] **Step 2: `firestore.indexes.json`**

Add composite index if using `joinCode` equality only (single-field auto). If collectionGroup used, add index — with `groupIds` approach, default indexes suffice:

```json
{
  "indexes": [],
  "fieldOverrides": []
}
```

- [ ] **Step 3: `firebase.json`**

```json
{
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  }
}
```

- [ ] **Step 4: Deploy rules**

```bash
npx firebase-tools login
npx firebase-tools use sandbox-ed1e2
npx firebase-tools deploy --only firestore:rules
```

Expected: deploy success.

- [ ] **Step 5: Manual verify permissions**

Non-member cannot write items (use second account without joining). Member cannot delete someone else’s item unless owner.

- [ ] **Step 6: Commit**

```bash
git add firestore.rules firestore.indexes.json firebase.json
git commit -m "feat: add Firestore security rules"
```

---

### Task 10: GitHub Pages deploy + polish

**Files:**
- Create: `public/404.html` (SPA fallback)
- Modify: `package.json` scripts (`predeploy`, `deploy`)
- Modify: `vite.config.ts` `base` to match repo name
- Polish: ensure Login/Dashboard/Group pages use shared sharp-edge CSS consistently

**Interfaces:**
- Produces: `npm run deploy` publishes `dist` to `gh-pages` branch

- [ ] **Step 1: SPA fallback**

`public/404.html` — copy of redirector:

```html
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <script>
      sessionStorage.redirect = location.href;
    </script>
    <meta http-equiv="refresh" content="0;URL='/Activities/'" />
  </head>
  <body></body>
</html>
```

In `src/main.tsx` before render:

```ts
const redirect = sessionStorage.redirect
delete sessionStorage.redirect
if (redirect && redirect !== location.href) {
  history.replaceState(null, '', redirect)
}
```

Adjust `/Activities/` to the real GitHub repo name used in `vite.config.ts` `base`.

- [ ] **Step 2: Deploy script**

```bash
npm install -D gh-pages
```

```json
"deploy": "npm run build && gh-pages -d dist"
```

- [ ] **Step 3: README**

Create `README.md` with: setup `.env`, enable Auth providers, deploy rules, `npm run dev`, `npm run deploy`, authorized domains for Google (add GitHub Pages URL).

- [ ] **Step 4: Build + test**

```bash
npm test
npm run build
```

Expected: all unit tests pass; build succeeds.

- [ ] **Step 5: Deploy**

```bash
npm run deploy
```

Manual checklist on live URL: login, create, join, list, spin, event, I’m in.

- [ ] **Step 6: Commit**

```bash
git add public/404.html src/main.tsx package.json README.md vite.config.ts
git commit -m "chore: GitHub Pages deploy and SPA fallback"
```

---

## Manual QA checklist (after Task 10)

- [ ] Email sign up / sign in / Google sign in
- [ ] Create group → see code on dashboard
- [ ] Join with code from second account
- [ ] Invalid code → “Group not found”
- [ ] Add items in multiple categories
- [ ] Edit/delete only as creator or owner
- [ ] Owner add/rename category; cannot remove non-empty category
- [ ] Spin multi-category; empty category blocked
- [ ] Create event from item; I’m in; title survives item delete
- [ ] Deep link refresh on GitHub Pages works

---

## Self-review (plan vs spec)

| Spec requirement | Task |
|---|---|
| Vite + React + Firebase + GitHub Pages | 1, 3, 10 |
| Email + Google auth, protected routes | 4 |
| Dashboard create/join by code | 5 |
| Default + owner-custom categories | 5, 6 |
| Shared lists, creator/owner edit | 6 |
| Multi-slot spinner + empty handling | 2, 7 |
| Lightweight events + I’m in | 8 |
| Firestore rules | 9 |
| Sharp simple UI | 1 (tokens), polished in 6–8, 10 |
| Unit tests for spin (+ join code) | 2 |
| No spin history / notifications | respected (YAGNI) |

No TBD placeholders. Types aligned: `Category`, `ListItem`, `Group`, `GroupEvent`, `spinCategories`, `generateJoinCode`, `groupIds` mirror for membership listing.
