# Activity Groups — Design Spec

**Date:** 2026-07-12  
**Status:** Approved for planning  
**Stack:** Vite + React SPA, Firebase Auth + Firestore, GitHub Pages

## Goal

A simple web app where people sign in, join groups with a code, maintain shared categorized lists (activities, food, places, etc.), spin to pick from those lists, and create lightweight events with an “I’m in” response.

## Product decisions

| Decision | Choice |
|---|---|
| Core focus | Groups as home base: shared lists + spinner anytime, plus light event planning |
| Auth | Email/password + Google; required so groups persist across devices |
| Events (v1) | Lightweight: activity/title, date/time, optional note, “I’m in” |
| Spinner | Multi-slot: user selects which categories to include; one result per category |
| Categories | Defaults on create (Activities, Food, Places); group owner can add/rename/remove |
| List permissions | Anyone in group can add; edit/delete = item creator or group owner |
| v1 scope | Lean only — no spin history, notifications, or rich profiles |
| Hosting | GitHub for source + GitHub Pages for the site; Firebase for auth/data |
| Visual style | Simple, sharp edges, small color palette, minimal chrome |

## Out of scope (v1)

- Spin history / “last N spins”
- Push or email notifications
- Member profiles beyond display name
- RSVP counts, bring-lists, or full calendars
- Public discovery of groups (join is by code only)
- Native mobile apps

## Architecture

```
Browser (React SPA)
  ├── Firebase Auth (email + Google)
  ├── Cloud Firestore (groups, members, items, events)
  └── GitHub Pages (static hosting)
```

No custom backend. Security is Auth + Firestore security rules. Firebase web config is provided via build-time env vars (normal for client apps).

### App routes

1. **Auth** — sign in / sign up  
2. **Dashboard** — list of joined groups; create group; join by code  
3. **Group** — three areas: Lists, Spin, Events  

### GitHub Pages note

Client-side routing needs a Pages fallback (e.g. `404.html` → `index.html`) so deep links to `/group/:id` work on refresh.

## Screens & features

### Auth

- Sign in / sign up with email+password and Google
- Successful auth navigates to Dashboard
- Unauthenticated users cannot access Dashboard or Group routes

### Dashboard

- Shows groups the user has joined (name + join code)
- **Create group:** name required; app generates a short join code; creator is owner; default categories: Activities, Food, Places
- **Join group:** enter code → become a member → group appears on dashboard
- If already a member, open the group (no duplicate membership)

### Group — Lists

- Items organized by category
- Add item: name + optional short note, assigned to a category
- Any member can add
- Edit/delete: item creator or group owner
- Owner can add, rename, or remove categories
- Removing a category is blocked while that category still has items (reassign or delete items first)

### Group — Spin

- User toggles which categories to include
- One spin yields one random item per selected category (client-side random choice)
- If a selected category has no items, do not spin; show which category is empty
- Results are displayed only; not persisted in v1

### Group — Events

- Create event: choose an existing list item or type a title; set date/time; optional note
- Members can mark **I’m in**
- Upcoming events listed simply (no calendar UI)
- If a linked list item is later deleted, the event keeps its own title string

## Data model

### `users/{uid}`

- `displayName` (string)
- `email` (string)
- `createdAt` (timestamp)

### `groups/{groupId}`

- `name` (string)
- `joinCode` (string, unique; 6 characters, uppercase letters + digits)
- `ownerId` (string, uid)
- `categories` (array of `{ id, name }`)
- `createdAt` (timestamp)

### `groups/{groupId}/members/{uid}`

- `role` (`owner` | `member`)
- `joinedAt` (timestamp)

### `groups/{groupId}/items/{itemId}`

- `name` (string)
- `note` (string, optional)
- `categoryId` (string)
- `createdBy` (string, uid)
- `createdAt` (timestamp)

### `groups/{groupId}/events/{eventId}`

- `title` (string)
- `itemId` (string, optional)
- `dateTime` (timestamp)
- `note` (string, optional)
- `createdBy` (string, uid)
- `going` (map of `uid → true`)
- `createdAt` (timestamp)

### Key flows

- **Join:** query `groups` where `joinCode == code` → write `members/{uid}` → show on dashboard  
- **Spin:** load items for selected categories → pick one at random per category in the client  
- **Live updates:** Firestore listeners on group items and events  

## Security rules (intent)

- Must be authenticated for all reads/writes
- Group documents and subcollections readable only by members
- Creating a group: signed-in user; also creates owner membership
- Joining: signed-in user may create their own `members/{uid}` doc when join code matches
- Items: create if member; update/delete if `createdBy == auth.uid` or user is group owner
- Categories: update group `categories` only if owner
- Events: create if member; update `going.{uid}` for self if member

## Error handling

- Unknown join code → “Group not found”
- Already a member → open group
- Spin with empty selected category → block spin; name the empty category
- Network / Firestore failures → visible inline or toast error; no silent failure on create/join
- Auth gate on all non-auth routes

## UI direction

- Sharp edges (no soft rounded card aesthetic)
- Simple, limited color palette
- Flat, readable layouts; one job per screen section
- Spinner and lists should feel playful but not cluttered

## Testing

- Unit tests for spin logic: multi-slot selection, empty category behavior, randomness from correct pools
- Manual checklist: auth (email + Google), create/join group, item CRUD + permissions, category owner edits, spin, create event, “I’m in”
- Firestore rules automated tests optional for a later pass

## Success criteria

- A friend can create an account, join a group via code, add activities, spin with others, and create a simple dated plan with “I’m in” — all from the shared GitHub Pages URL.
