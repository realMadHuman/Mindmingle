# Mindmingle: Complete Project Guide

This is the master document for Mindmingle. After reading it you should be able to answer any question about what the app does, how it is built, how data flows, how to run, test, deploy and extend it, and why things were done the way they were.

**Related docs:** [CODEBASE_GUIDE.md](CODEBASE_GUIDE.md) (file-by-file reference) · [HOW_TO_CHANGE_ANYTHING.md](HOW_TO_CHANGE_ANYTHING.md) (change recipes). This guide overlaps with them on purpose so it can stand alone.

**Contents**
1. [What Mindmingle is](#1-what-mindmingle-is)
2. [Quick facts](#2-quick-facts)
3. [Run it](#3-run-it)
4. [The app from a user's point of view](#4-the-app-from-a-users-point-of-view)
5. [Architecture](#5-architecture)
6. [Authentication, privacy and security](#6-authentication-privacy-and-security)
7. [Data model](#7-data-model)
8. [REST API reference](#8-rest-api-reference)
9. [Real-time (Socket.IO) reference](#9-real-time-socketio-reference)
10. [Backend walkthrough](#10-backend-walkthrough)
11. [Frontend walkthrough](#11-frontend-walkthrough)
12. [Feature deep dives](#12-feature-deep-dives)
13. [Shared values that must stay in sync](#13-shared-values-that-must-stay-in-sync)
14. [Testing](#14-testing)
15. [Configuration and deployment](#15-configuration-and-deployment)
16. [Design system](#16-design-system)
17. [Known limitations and roadmap](#17-known-limitations-and-roadmap)
18. [FAQ](#18-faq)
19. [Glossary](#19-glossary)

---

## 1. What Mindmingle is

Mindmingle is a full-stack mental-wellness web app. A signed-in user can:

| Capability | In one line |
|---|---|
| **Mindfulness exercises** | Browse 6 guided exercises with step-by-step instructions. |
| **Mood tracking** | Log one of 8 moods with an optional note, and see a trend chart and history. |
| **Goals and achievements** | Set numeric goals ("5 meditations"), log progress, and unlock three achievements. |
| **Reminders** | Save scheduled mindfulness reminders (stored only, not yet delivered). |
| **Community** | Post anonymously with a mood and category, search, filter, and like. |
| **Find people by mood** | See who recently posted feeling the same way. |
| **Anonymous 1:1 chat** | Start a private real-time conversation with a poster. Both sides see only aliases. |
| **Peer support request** | Create an anonymous "connection request" and receive an alias (no live matching yet). |
| **Dashboard** | A daily reflection, stats, quick actions and the last 3 moods. |

The guiding principles are **privacy** (no identity is ever exposed to other users) and **calm UX** (soft sage, lavender, ivory and peach palette).

## 2. Quick facts

| Item | Value |
|---|---|
| Architecture | Single-page app (React) + REST API and WebSocket server (Express) + MongoDB |
| Frontend | React 18, Vite 5, React Router 6, Material UI 5, axios, Recharts, socket.io-client |
| Backend | Node.js, Express 4, Mongoose 8, JWT (jsonwebtoken), bcryptjs, express-validator, helmet, cors, morgan, socket.io |
| Database | MongoDB (any: local, Docker, Atlas) |
| Dev ports | Frontend `5173` (set in `vite.config.js`), API `3000` |
| API base URL | `http://localhost:3000/api/v1` (the same routes also exist without the `/api/v1` prefix) |
| Auth | JWT bearer token, 7-day expiry, stored in browser `localStorage` |
| Real-time | Socket.IO on the API's origin, same JWT |
| Tests | Backend: Jest + Supertest + mongodb-memory-server (50 tests). Frontend: Vitest + Testing Library (17 tests) |
| Repo layout | `backend/`, `frontend/`, `docs/`, root `README.md` |

```
/
├── README.md
├── docs/            PROJECT_GUIDE.md (this file), CODEBASE_GUIDE.md, HOW_TO_CHANGE_ANYTHING.md
├── backend/
│   ├── scripts/dev-memory.js
│   ├── src/  app.js, server.js, config/, constants/, controllers/, middleware/,
│   │         models/, realtime/, routes/, services/, utils/
│   └── tests/
└── frontend/
    ├── index.html, vite.config.js
    └── src/  main.jsx, App.jsx, config.js, api/, components/, constants/, context/,
              hooks/, layouts/, pages/, realtime/, styles/, tests/, theme/, utils/
```

## 3. Run it

**Prerequisites:** Node.js 18+ and npm. MongoDB is optional (see "no MongoDB" below).

```powershell
# 1) Backend
cd backend
copy .env.example .env        # edit values if needed
npm install
npm run dev                   # needs MongoDB at MONGODB_URI
#   or, with no MongoDB installed (throwaway in-memory database, data lost on exit):
npm run dev:memory

# 2) Frontend (second terminal)
cd frontend
copy .env.example .env
npm install
npm run dev                   # http://localhost:5173
```

**Environment variables**

| File | Variable | Default | Meaning |
|---|---|---|---|
| `backend/.env` | `PORT` | 3000 | API port |
| | `MONGODB_URI` | `mongodb://localhost:27017/mindmingle` | Database |
| | `JWT_SECRET` | a dev default | Signs login tokens **and** derives community aliases. Set a strong value in production. |
| | `NODE_ENV` | development | `test` disables request logging |
| `frontend/.env` | `VITE_API_BASE_URL` | `http://localhost:3000/api/v1` | API URL. The WebSocket URL is its origin. Baked in at build time. |

**npm scripts**

| Where | Script | What it does |
|---|---|---|
| backend | `npm run dev` | nodemon, auto-restarts |
| backend | `npm start` | plain node (production) |
| backend | `npm run dev:memory` | API on an in-memory MongoDB |
| backend | `npm test` | Jest suite (first run downloads about 500 MB of MongoDB binary) |
| frontend | `npm run dev` | Vite dev server |
| frontend | `npm run build` | Production bundle in `dist/` |
| frontend | `npm run preview` | Serve the built bundle |
| frontend | `npm test` | Vitest |

Health check: `GET http://localhost:3000/health` returns `{"status":"ok"}`.

## 4. The app from a user's point of view

### Public pages (no login)

| URL | Page | What happens |
|---|---|---|
| `/` | Landing | Hero, four feature cards, and "Sign Up" / "Log In" buttons. If already signed in, the buttons become "Go to Dashboard". |
| `/signup` | Sign up | Full name, email, password (≥ 8 characters), confirmation. On success the user is logged in and sent to the dashboard after about 1 second. |
| `/login` | Log in | Email and password. On success the user goes to the page they originally tried to open, or the dashboard. |

### Logged-in pages (sidebar shell)

Any logged-in URL visited without a valid session redirects to `/login`. After login the user returns to that URL.

| URL | Page | What the user can do |
|---|---|---|
| `/dashboard` | Dashboard | Read the daily reflection (one of 4, chosen by day of month). See check-in count, reminder count, practice count. Use quick-action tiles. See the last 3 moods. |
| `/exercises` | Exercises | View 6 exercise cards. Expand "View Instructions" for a numbered guide. Refresh. |
| `/mood` | Mood Tracker | Pick a mood, add notes (≤ 500 characters), record it. See a trend line chart and the full history (newest first). |
| `/goals` | Goals | Add a goal (title ≤ 100, target 1–1000). "Log progress" adds 1. Delete. See three achievements (locked ones are greyed). |
| `/community` | Community | Share a post (message ≤ 500, mood required, category). Search, filter by category and by mood. Like posts. **Chat** with an author. When a mood filter is on, a "People feeling X" panel lists recent posters with Chat buttons. |
| `/messages`, `/messages/:conversationId` | Messages | Inbox on the left and chat on the right (phones show one at a time). Messages arrive live. Enter sends, Shift+Enter makes a new line. Unread badge in the sidebar. |
| `/peer-support` | Peer Support | Crisis disclaimer, an anonymous "connect" request that returns an alias and "pending" status, how anonymity works, hotline numbers. |
| `/reminders` | Reminders | Create a reminder (exercise, frequency, time). List saved reminders. A banner states that push delivery is not available. |

Any unknown URL redirects to `/`.

### Typical journeys

- **New user:** `/` → Sign Up → Dashboard → log first mood on `/mood` → see the chart.
- **Find a friend:** `/community` → post feeling "Anxious" → choose the "😰 Anxious" filter → "People feeling Anxious" → Chat → `/messages/<id>` → send.
- **Reply:** the other user sees an unread badge on Messages instantly, opens the chat, and the message is marked read.

## 5. Architecture

```
┌────────────────────────── Browser ───────────────────────────┐
│ React SPA                                                    │
│  pages ─ hooks ─ api (axios) ──────┐                         │
│            └──── realtime (socket.io-client) ─┐              │
└─────────────────────────────────────────────┼──────────────┘
                 HTTPS REST (JWT header)       │  WebSocket (JWT in handshake)
┌────────────────────────────────────────────┴──┴─────────────┐
│ Node process: http.Server                                    │
│   Express app ── routes → middleware → controllers ┐         │
│   Socket.IO   ── realtime/socket.js ───────────────┼→ services/chatService
│                         emitter.js ←───────────────┘         │
│                  models (Mongoose)                           │
└──────────────────────────────┬───────────────────────────────┘
                               ▼
                           MongoDB
```

### Backend layers

| Layer | Folder | Responsibility |
|---|---|---|
| Routes | `routes/` | URL → middleware chain → controller. Declares validation rules. |
| Middleware | `middleware/` | `auth` (JWT), `validate` (express-validator result), `validateObjectId`, `errorHandler`. |
| Controllers | `controllers/` | Request handling and response shaping. |
| Services | `services/` | Logic shared by several entry points. Currently `chatService` (used by REST and WebSocket). |
| Realtime | `realtime/` | Socket.IO setup (`socket.js`) and a tiny `emitter.js` so any code can push events. |
| Models | `models/` | Mongoose schemas. |
| Config, constants, utils | `config/`, `constants/`, `utils/` | Env loading, DB connection, the moods list, alias generation. |

**Request lifecycle (REST):** `Express app` → helmet, CORS, morgan, JSON parser → router → `auth` → validators → `validate` → controller → model → JSON response. Any thrown error reaches `errorHandler`.

### Frontend layers

| Layer | Folder | Responsibility |
|---|---|---|
| Entry | `main.jsx`, `App.jsx` | Providers (theme, auth) and routes. |
| Layouts | `layouts/` | `PublicLayout` (navbar and footer) and `AppLayout` (sidebar shell, socket connection). |
| Pages | `pages/` | One per route. Compose hooks and components. |
| Components | `components/` | Feature components, plus `common/`, `layout/` and `auth/` building blocks. |
| Hooks | `hooks/` | Data loading, form submission, and socket subscriptions. |
| API | `api/` | One small function per endpoint. |
| Realtime | `realtime/socket.js` | The shared socket connection. |
| Theme, constants, utils | `theme/`, `constants/`, `utils/` | Design tokens, shared lists, helpers. |

**Routing:** `App.jsx` uses layout routes: `PublicLayout` wraps `/`, `/login`, `/signup`. `ProtectedRoute` wraps `AppLayout`, which wraps all logged-in pages.

**State management:** there is no Redux. Server data lives in hooks (`useApiResource`), form submission state lives in `useSubmitAction`, auth lives in `AuthContext`, and live updates come in through socket subscriptions.

## 6. Authentication, privacy and security

### Authentication flow
1. `POST /auth/signup` or `/auth/login` returns `{ token, user }`.
2. `AuthContext.login()` stores both in `localStorage` (`token`, `user`) and in React state.
3. The axios request interceptor adds `Authorization: Bearer <token>` to every request.
4. The backend `auth` middleware verifies the JWT and sets `req.userId`. Failure returns **401** `Authentication required. Token is missing or invalid`.
5. If any API call returns 401, the axios response interceptor clears `localStorage` and redirects to `/login` (unless already on `/`, `/login` or `/signup`).
6. `AuthContext` listens for the browser `storage` event, so logging out in one tab logs out the others.
7. Tokens expire after **7 days** (`authController.generateToken`).

### Passwords
Hashed with **bcrypt, 12 rounds**, in a Mongoose `pre('save')` hook (`User.js`). The password field is stripped by `toJSON`. Login returns the same error for an unknown email and a wrong password.

### Anonymity model (the core privacy rule)
- Other users only ever see an **alias**: `Anonymous_` + 6 hex characters.
- The alias is `HMAC-SHA256(JWT_SECRET, userId)` truncated to 6 hex characters (`utils/alias.js`). It is stable per user and cannot be reversed to the id without the secret.
- Posts, people search, conversations and socket events never include `userId`, name, email, `senderId` or `participants`. Tests assert this.
- The **peer-support** alias (`AnonymousUser_xxxxxx`) is random per request and unrelated to the community alias.
- A 6-hex alias gives about 16.7 million values. Two users could in theory collide, which is cosmetic only (the pair key still uses real ids).

### Authorization rules
- Every data query for goals, moods, reminders and conversations is scoped to `req.userId`.
- Other users' goals return **404**, not 403, so existence is not revealed.
- A conversation is only readable or writable by its two participants (404 otherwise), over both REST and the socket.
- You cannot start a chat with yourself (400).

### Input validation and hardening
- Validation on the server (express-validator plus Mongoose schema limits). The frontend validates too, but only for user experience.
- `validateObjectId` blocks malformed ids early (400).
- Community search text is regex-escaped.
- `helmet` sets security headers. Request bodies are parsed as JSON and urlencoded.
- Errors are centralised in `errorHandler`, which hides internals.

### Known weaknesses (be honest in reviews)
- CORS (REST and socket) currently allows any origin. Restrict it before production.
- `JWT_SECRET` has a built-in development fallback.
- Tokens live in `localStorage` (readable by any XSS). httpOnly cookies would be safer.
- No rate limiting on login, posting or messaging.
- No account deletion, password reset, email verification, blocking or reporting.

## 7. Data model

MongoDB collections (Mongoose model name in brackets). All ids are ObjectIds. `userId` always refers to `User`.

```
User 1───* MoodEntry        User 1───* Reminder       User 1───* Goal
User 1───* PeerSupportConnection
User 1───* Post   (Post.likes[] ─→ User)
User *───* User  via Conversation (exactly 2 participants) 1───* Message
```

| Model | Fields | Constraints and notes |
|---|---|---|
| **User** | `name`, `email`, `password`, `createdAt`, `updatedAt` | `email` unique and lowercased. Password hashed on save. |
| **MoodEntry** | `userId`, `mood`, `notes`, `date` | `mood` ∈ the 8 moods. `notes` ≤ 500. `date` defaults to now. |
| **Reminder** | `userId`, `exercise`, `frequency`, `time`, `createdAt` | `frequency` ∈ Daily, Weekly, Weekdays, Weekends. `time` is a string like "08:00". |
| **PeerSupportConnection** | `userId`, `anonymousAlias`, `message`, `status`, `createdAt` | `status` is "pending" for now. |
| **Goal** | `userId` (indexed), `title`, `target`, `progress`, `createdAt` | Title ≤ 100. Target 1–1000. Progress ≥ 0 and capped at the target by the API. |
| **Post** | `userId`, `alias`, `body`, `category`, `mood`, `likes[]`, `createdAt` (indexed) | Body ≤ 500. `category` ∈ General, Anxiety, Self-Care, Motivation. `mood` indexed, optional in the schema (older posts), required by the create route. |
| **Conversation** | `participants[2]`, `pairKey` (unique), `lastMessage`, `lastMessageAt`, `createdAt` | `pairKey` = the two user ids sorted and joined with `_`, so one conversation per pair. `lastMessageAt` is `null` until the first message. Only conversations with a message appear in the inbox. |
| **Message** | `conversationId` (indexed), `senderId`, `body`, `readAt`, `createdAt` | Body ≤ 1000. `readAt` is `null` while unread. |

**Derived, not stored:** achievements and streaks (computed from `MoodEntry` and `Goal` on each request), unread counts (messages with `readAt: null` sent by the other participant).

## 8. REST API reference

**Base:** `/api/v1` (also available at the root `/`). JSON in, JSON out. **Auth** means header `Authorization: Bearer <jwt>`.

### Error format (all endpoints)

| Status | Body | When |
|---|---|---|
| 400 | `{ "error": "Validation failed", "details": ["..."] }` | Bad input (express-validator or Mongoose validation) |
| 401 | `{ "error": "Authentication required. Token is missing or invalid" }` | Missing or invalid token (login failure uses `Invalid email or password`) |
| 404 | `{ "error": "Route not found" }` or `"... not found"` | Unknown route, or a record that is not yours |
| 409 | `{ "error": "Email already in use" }` | Duplicate signup |
| 500 | `{ "error": "<message>" }` | Unexpected error |

### Auth
| Method and path | Auth | Request | Success response |
|---|---|---|---|
| `POST /auth/signup` | No | `{ name, email, password }` (name required, valid email, password ≥ 8) | `201 { message, token, user: {id,name,email} }` |
| `POST /auth/login` | No | `{ email, password }` | `200 { token, user }` |

### Exercises, mood, reminders, peer support
| Method and path | Auth | Request | Success response |
|---|---|---|---|
| `GET /mindfulness-exercises` (alias `/exercises`) | Yes | none | `200 { exercises: [{ id, title, description, instructions[] }] }` (6 items) |
| `POST /mood-tracking` (alias `/mood`) | Yes | `{ mood, notes? }` | `201 { message, entry: {id,mood,notes,date} }` |
| `GET /mood-history` (alias `/moods`) | Yes | none | `200 { entries: [...] }` newest first |
| `POST /reminders` | Yes | `{ exercise, frequency, time }` | `201 { message, reminder: {id,exercise,frequency,time} }` |
| `GET /reminders` | Yes | none | `200 { reminders: [...] }` newest first |
| `POST /peer-support/connect` (alias `/peer-support`) | Yes | `{ message? }` (string) | `200 { message, anonymousAlias, status: "pending" }` |

### Goals and achievements
| Method and path | Auth | Request | Success response |
|---|---|---|---|
| `GET /goals` | Yes | none | `200 { goals: [{ id, title, target, progress, completed }] }` |
| `POST /goals` | Yes | `{ title (≤100), target (int 1–1000) }` | `201 { message, goal }` |
| `POST /goals/:id/progress` | Yes | none | `200 { goal }` (+1, capped at the target) |
| `DELETE /goals/:id` | Yes | none | `200 { message }`. `404` if it is not yours. |
| `GET /achievements` | Yes | none | `200 { streak, achievements: [{ id, title, description, unlocked }] }` |

Achievement rules: **mindful-beginner** (at least 1 mood entry), **streak** "3-Day Streak" (≥ 3 consecutive UTC days with a check-in, ending today or yesterday), **wellness-champion** (at least 1 completed goal).

### Community
| Method and path | Auth | Request | Success response |
|---|---|---|---|
| `GET /community/posts` | Yes | query `category?`, `q?` (search), `mood?` | `200 { posts: [{ id, alias, body, category, mood, likeCount, liked, mine, createdAt }] }` newest first, max 50 |
| `POST /community/posts` | Yes | `{ body (≤500), mood (required), category? }` | `201 { message, post }` |
| `POST /community/posts/:id/like` | Yes | none | `200 { post }` (toggles your like) |
| `GET /community/people?mood=` | Yes | query `mood` (required, valid) | `200 { people: [{ alias, mood, postCount, latestPostId, latestPostAt }] }` excludes you, max 20 |

### Chat (REST side)
| Method and path | Auth | Request | Success response |
|---|---|---|---|
| `POST /chats` | Yes | `{ postId }` (Mongo id) | `200 { conversation: { id, partnerAlias } }`. Idempotent per pair. `400` if the post is yours, `404` if the post is missing. |
| `GET /chats` | Yes | none | `200 { conversations: [{ id, partnerAlias, lastMessage, lastMessageAt, unreadCount }] }` (only chats with messages, max 50) |
| `GET /chats/unread-count` | Yes | none | `200 { unreadCount }` |
| `GET /chats/:id/messages` | Yes | none | `200 { partnerAlias, messages: [{ id, body, mine, createdAt }] }` (last 200, oldest first). **Side effect:** marks the partner's messages read. `404` for non-participants. |
| `POST /chats/:id/messages` | Yes | `{ body (≤1000) }` | `201 { message }` (REST fallback. The app normally sends over the socket.) |

### Public utilities
| Method and path | Auth | Response |
|---|---|---|
| `GET /health` | No | `{ status: "ok" }` |
| `GET /mobile-accessibility` | No | `{ status, responsive, message, features[] }` |

## 9. Real-time (Socket.IO) reference

**Connect:** `io(<API origin>, { auth: { token: <jwt> } })`. An invalid token fails with the `connect_error` message `Authentication required`. On connect the server puts the socket into the private room `user:<userId>`.

| Direction | Event | Payload | Notes |
|---|---|---|---|
| Client → server | `message:send` | `{ conversationId, body }` plus an **ack** callback | Ack: `{ ok: true, message }` or `{ ok: false, error }` |
| Server → client | `message:new` | `{ conversationId, message: {id, body, mine, createdAt}, senderAlias? }` | Sent to **both** participants. `mine` is set per recipient. `senderAlias` only appears for the recipient. The sender's other tabs receive it with `mine: true`. |
| Server → client | `chat:read` | `{ conversationId }` | Sent to the reader's own tabs after they open a thread that had unread messages. Used to refresh badges. |

**Both REST and socket sends** go through `chatService.sendMessage`, so they validate, store and broadcast identically.

**Client behaviour (`hooks/useChatMessages.js` etc.):**
- On `connect` (including reconnects) the thread, inbox and unread count are refetched, so nothing is lost while offline.
- Sending uses the socket if connected (8 s ack timeout), otherwise the REST endpoint.
- Incoming messages are de-duplicated by id.
- A new message from the partner triggers a thread reload, which also marks it read.

## 10. Backend walkthrough

| File | What it does |
|---|---|
| `server.js` | Connects to MongoDB, wraps Express in `http.createServer`, calls `initSocket`, listens, and shuts down gracefully on SIGINT/SIGTERM. Only auto-starts when run directly. |
| `app.js` | Express app: helmet, CORS (permissive), morgan, parsers, `/health`, the API router (mounted at `/api/v1` and `/`), a 404 handler and `errorHandler`. **Register new route modules here.** |
| `config/env.js`, `config/db.js` | Environment values and `connectDB` / `disconnectDB`. |
| `constants/moods.js` | The single backend list of valid moods. |
| `middleware/auth.js` | JWT check → `req.userId`. |
| `middleware/validate.js` | Turns express-validator errors into a 400 response. |
| `middleware/validateObjectId.js` | `validateObjectId('id')` guards `:id` params. |
| `middleware/errorHandler.js` | Maps duplicate-key → 409, Mongoose validation → 400, JWT errors → 401, else 500. |
| `models/*.js` | The eight schemas in section 7. |
| `routes/*.js` | One per feature: `auth`, `exercises`, `mood`, `reminders`, `peerSupport`, `goals` (also achievements), `community`, `chats`, `mobile`. |
| `controllers/*.js` | One per feature. `achievementController` derives achievements. `chatController` handles chat HTTP. |
| `services/chatService.js` | `sendMessage` (validate, save, update the conversation preview, emit `message:new` to both users). Also `partnerId`, `findMine`. |
| `realtime/socket.js` | Socket.IO server: JWT handshake auth, room join, `message:send` handler. |
| `realtime/emitter.js` | `setIO` and `emitToUser(userId, event, payload)`. A no-op until sockets are initialised, so REST-only tests work. |
| `utils/alias.js` | `aliasForUser(userId)`. |
| `scripts/dev-memory.js` | Starts an in-memory MongoDB, then starts the server. |

Design rules followed throughout: scope every query by `userId`; build response objects field by field (never return raw documents); keep business logic out of route files and out of the socket file.

## 11. Frontend walkthrough

### Bootstrapping
`main.jsx` → `ThemeProvider` (MUI theme) → `CssBaseline` → `AuthProvider` → `App`. `config.js` exports `API_BASE_URL` and `SOCKET_URL`.

### Auth
- `context/AuthContext.jsx`: `user`, `token`, `isAuthenticated`, `login(user, token)`, `logout()`. Persists to `localStorage` and syncs across tabs.
- `components/ProtectedRoute.jsx`: redirects to `/login` and remembers the original location.
- `api/axiosClient.js`: base URL, 10 s timeout, token interceptor, 401 interceptor.

### Hooks (`src/hooks/`)

| Hook | Purpose |
|---|---|
| `useApiResource(fetcher, select, fallbackError, params?)` | Generic list loader. Returns `{items, loading, error, setError, reload, setItems}`. Refetches when `params` change. `fetcher` and `select` must be module-level (stable). |
| `useMoodHistory`, `useReminders`, `useExercises`, `useGoals`, `useAchievements`, `useCommunityPosts`, `useMoodPeople`, `useConversations` | One-line bindings of `useApiResource` (the last one also refreshes on socket events). |
| `useSubmitAction(action, {fallbackError, defaultSuccess, onDone})` | Write wrapper: `{submit, loading, error, success, result, clear}`. The reset callback runs only on success. |
| `useDebouncedValue(value, ms)` | Used for community search. |
| `useStartChat()` | Creates or opens a chat from a post id, then navigates to it. |
| `useChatMessages(conversationId)` | One thread: load, live append, send (socket or REST fallback), resync on reconnect. |
| `useUnreadCount(refreshKey)` | Sidebar badge. Refreshes on socket events and navigation. |
| `useSocketEvent(event, handler)`, `useSocketStatus()` | Subscribe to socket events and read connection status. |

### Pages and key components
See the table in section 4 for pages. Reusable pieces:

| Group | Components |
|---|---|
| Common | `Brand`, `IconBadge`, `PageHeader`, `SectionCard`, `EmptyState`, `PasswordField` |
| Layout | `Sidebar`, `PublicNavbar`, `Footer`, plus `AuthShell` for login/sign-up |
| Feedback | `AlertMessage`, `LoadingSpinner` |
| Mood | `MoodSelector`, `MoodTrendChart`, `MoodHistoryItem` |
| Exercises and reminders | `ExerciseCard`, `ReminderForm`, `ReminderItem` |
| Goals | `GoalForm`, `GoalCard`, `AchievementList` |
| Community | `PostComposer`, `PostCard`, `MoodPeople` |
| Chat | `ConversationList`, `ChatWindow`, `MessageBubble` |
| Peer support | `PeerSupportForm` |

### Socket lifecycle
`AppLayout` calls `connectSocket()` when it mounts and `disconnectSocket()` when it unmounts, so the connection exists only while the user is inside the logged-in area. The JWT is read from `localStorage` on every (re)connect.

## 12. Feature deep dives

### Mood tracking and chart
1. `MoodSelector` shows 8 tiles (from `constants/moods.js`) and a notes box.
2. Submit → `POST /mood-tracking` → history reloads.
3. `MoodTrendChart` maps each mood to a score (Excited 5, Happy 4, Calm 3.5, Neutral 2.5, Anxious 1.8, Stressed 1.5, Sad 1, Angry 0.8) and plots oldest → newest. Y-axis ticks: 5 Excited, 4 Happy, 3 Calm, 2 Neutral, 1 Low.
4. Unknown moods fall back to score 2.5 and the ✨ emoji.

### Goals and achievements
- Progress uses an **atomic** conditional update (`progress < target`), so rapid clicks cannot overshoot the target.
- After any change the page reloads goals **and** achievements, so a newly unlocked badge appears immediately.

### Community
- `alias` is computed on write and stored with the post.
- List: newest 50, optional `category`, case-insensitive `q` text search, and `mood`.
- `liked` and `mine` are computed per viewer. Liking swaps in the server's updated post, with no full reload.
- Posts created before moods existed have `mood: null` and show no mood chip.

### Find people by mood
`GET /community/people?mood=X` groups posts of mood X by author (excluding you), most recent first, returning alias, post count and the latest post id. The **Chat** button on that list uses `latestPostId`, which is how a chat is started without ever exposing a user id.

### Anonymous chat (end to end)
1. User A clicks **Chat** on B's post → `POST /chats {postId}`.
2. Server finds the post's author (B), refuses self-chat, upserts the conversation by `pairKey` (a race on first creation is handled by retrying on a duplicate-key error), and returns `{id, partnerAlias}` (B's alias).
3. A is navigated to `/messages/<id>`. The thread loads (`GET /chats/:id/messages`).
4. A types and presses Enter. `message:send` goes over the socket and the ack returns the saved message.
5. Server stores the message, sets the conversation preview (`lastMessage`, `lastMessageAt`), and emits `message:new` to B's room (`mine:false`, with `senderAlias`) and to A's room (`mine:true`, for A's other tabs).
6. B's open inbox reloads, the sidebar badge increments, and if B has that chat open the thread reloads and marks the message read, which emits `chat:read` to B's other tabs.
7. A conversation only appears in the inbox once it has at least one message. The same pair always reuses the same conversation, whoever starts it.

### Peer support (current scope)
`POST /peer-support/connect` stores a request with a random alias and status "pending" and returns them. There is no matching or live chat on this page. Live anonymous chat is the Community → Messages feature.

### Reminders (current scope)
Reminders are saved and listed only. There is no scheduler, email or push, and the UI says so.

## 13. Shared values that must stay in sync

| Value | Backend | Frontend |
|---|---|---|
| Moods | `backend/src/constants/moods.js` | `frontend/src/constants/moods.js` (`label`) |
| Reminder frequencies | `models/Reminder.js` and `routes/reminders.js` | `constants/reminders.js` |
| Post categories | `models/Post.js` (`CATEGORIES`) | `constants/community.js` |
| Post length 500 | `models/Post.js`, `routes/community.js` | `constants/community.js` |
| Mood note length 500 | `models/MoodEntry.js`, `routes/mood.js` | `components/MoodSelector.jsx` |
| Chat message length 1000 | `models/Message.js`, `services/chatService.js`, `routes/chats.js` | `components/ChatWindow.jsx` |
| Password min 8 | `routes/auth.js` | `pages/SignUpPage.jsx` |
| Goal limits (title 100, target 1–1000) | `models/Goal.js`, `routes/goals.js` | `components/GoalForm.jsx` |
| Response shapes | controllers | `select` functions in `hooks/` |

## 14. Testing

**Backend (Jest, 50 tests, `npm test`)** uses an in-memory MongoDB through `tests/testHelper.js` (`connect`, `clear`, `close`).

| File | Covers |
|---|---|
| `auth.test.js` | Signup, login, duplicates, validation, password hashing |
| `exercise.test.js` | Auth required, at least 6 exercises |
| `mood.test.js` | Record, history, validation, user isolation |
| `reminder.test.js` | Create, list, validation, user isolation |
| `peerSupport.test.js` | Alias returned, no identity leak |
| `mobile.test.js` | Health and mobile endpoints |
| `goals.test.js` | CRUD, ownership, progress cap, achievements |
| `community.test.js` | Posting, validation, alias stability, filters, search, likes, mood filter, people search, privacy |
| `chats.test.js` | Start chat, idempotence, self-chat, unread, read marking, outsiders blocked, validation |
| `socket.test.js` | Auth rejection, live delivery, multi-tab sync, persistence, REST pushed live, outsider refused, `chat:read` |

**Frontend (Vitest, 17 tests, `npm test`)**: `LoginPage`, `SignUpPage`, `ProtectedRoute`, `GoalForm`, `PostComposer`. `tests/setup.js` mocks `matchMedia` and `ResizeObserver` and clears `localStorage` after each test.

**Not covered by automated tests:** chat UI components, chart rendering, dashboard, layouts, and the real browser socket (verified manually). Add tests when changing them.

**Manual smoke test:** sign up → log a mood → create a goal and log progress → post in Community with a mood → open a second browser as another user → Community → filter by that mood → Chat → send and confirm instant delivery and the unread badge → refresh a protected page (stay logged in) → log out.

## 15. Configuration and deployment

1. **Backend:** set `NODE_ENV=production`, a long random `JWT_SECRET`, and a real `MONGODB_URI`. Start with `npm start`. Keep it to **one process** (or add the Socket.IO Redis adapter for several).
2. **CORS:** in `backend/src/app.js` change the fallback so unknown origins are rejected, and in `backend/src/realtime/socket.js` replace `origin: true` with your domain.
3. **Frontend:** set `VITE_API_BASE_URL` to the public API URL, run `npm run build`, and serve `frontend/dist/` statically.
4. **SPA fallback:** configure the host to serve `index.html` for unknown paths (so refreshing `/dashboard` works).
5. **WebSockets:** any reverse proxy must allow WebSocket upgrades to the API host.
6. **HTTPS** everywhere, because tokens travel in headers.
7. **Changing `JWT_SECRET`** logs everyone out and changes every community alias.

## 16. Design system

| Token | Value | Use |
|---|---|---|
| Sage | `#A7C4A0` | Active nav, borders, accents |
| Green (primary) | `#4F7A5C` | Buttons, links, own chat bubbles |
| Deep green | `#2F4F3E` | Headings, hover |
| Lavender | `#D8C4F0` | Secondary surfaces, partner bubbles (tinted `#EEE6F9`) |
| Peach | `#F6D9C6` | Highlights |
| Ivory | `#FAF7F0` | Page background |
| Fonts | Lora (headings), Nunito Sans (body) | Loaded from Google Fonts in `index.html` |
| Shapes | Buttons pill-shaped, cards radius about 20 px with a faint green border | Defined in `theme/index.js` |

Tokens live in `frontend/src/theme/palette.js` (colours and the soft `tones` pairs) and `theme/index.js` (MUI theme). Pages use theme names (`'primary.main'`, `'text.secondary'`) rather than hex codes wherever possible. The layout is responsive: a permanent sidebar on desktop and a drawer on phones. The chat shows one pane at a time on small screens.

## 17. Known limitations and roadmap

**Limitations:** reminders are never delivered. Peer support has no matching. Community has no replies, deleting or reporting. There is no blocking, typing indicator or "seen" display in chat. There is no profile/settings page, password reset or email verification. Streaks use UTC days. Single-process sockets. See section 6 for security gaps.

**Reasonable next steps (roughly by value):** rate limiting, CORS and cookie hardening, blocking and reporting, a reminders scheduler (`node-cron` plus email or web push), replies on posts, typing indicators, a settings page, route-level code splitting (the bundle is about 900 KB), and a Socket.IO Redis adapter for scaling.

## 18. FAQ

**General**

1. **What does Mindmingle do?** It's a mental-wellness app with exercises, mood tracking, goals, reminders, an anonymous community and anonymous live chat (section 1).
2. **Which technologies does it use?** React, MUI, Vite on the frontend. Express, Mongoose, Socket.IO on the backend. MongoDB for data (section 2).
3. **Where is the code for X?** Use the table in `HOW_TO_CHANGE_ANYTHING.md` §1, or the walkthroughs in sections 10 and 11.
4. **Is there a mobile app?** No. It is a responsive web app (sidebar becomes a drawer on phones).

**Running and config**

5. **Do I need MongoDB installed?** No. Use `npm run dev:memory` (data resets on exit).
6. **Which ports are used?** API 3000, frontend 5173. The WebSocket uses the API's port.
7. **How do I point the frontend at a different API?** Set `VITE_API_BASE_URL` in `frontend/.env` and restart (rebuild for production).
8. **Why do backend tests take long the first time?** `mongodb-memory-server` downloads a MongoDB binary (about 500 MB) once.
9. **I changed `JWT_SECRET`. What happens?** Existing tokens stop working, so everyone has to log in again. All community and chat aliases also change.

**Accounts and security**

10. **How long does a login last?** 7 days.
11. **Where is the token stored?** In browser `localStorage`.
12. **How are passwords stored?** bcrypt-hashed (12 rounds). They are never returned by the API.
13. **What happens when a token expires mid-session?** The next API call returns 401, the app clears the session and redirects to `/login`.
14. **Can users see each other's names or emails?** No. Only aliases (section 6).
15. **Can a user read another user's moods, goals or chats?** No. Everything is scoped to the signed-in user, and other users' records return 404.
16. **Is the app safe to deploy as-is?** Not yet. See "Known weaknesses" in section 6 and the deployment checklist in section 15.

**Moods, goals, community**

17. **What moods exist?** Happy, Sad, Anxious, Calm, Angry, Neutral, Excited, Stressed.
18. **How do I add a mood?** Add it to `backend/src/constants/moods.js` and `frontend/src/constants/moods.js` (give it a chart score).
19. **How is the 3-day streak calculated?** Consecutive UTC calendar days with at least one mood entry, counting back from today (or yesterday if you haven't logged today).
20. **Why can't progress exceed the target?** The server increments only while `progress < target`, in one atomic update.
21. **Is a mood required on community posts?** Yes for new posts (400 otherwise). Old posts without one still display.
22. **Are my community posts linked to me?** Only through an alias that only the server can map to your user id.
23. **What does "People feeling X" show?** Up to 20 other users who recently posted with mood X, newest first, as aliases with post counts.

**Chat**

24. **How does real-time work?** Socket.IO over WebSocket, authenticated with the same JWT. Messages are saved first, then pushed (section 9).
25. **What if the socket disconnects?** The chat shows "Reconnecting…". Sending falls back to REST, and everything is refetched on reconnect.
26. **Can I chat with myself?** No (400).
27. **Can two users have two conversations?** No. One conversation per pair, whoever starts it.
28. **Why doesn't a new chat show in the inbox immediately?** Conversations appear after the first message, so empty chats don't clutter either inbox.
29. **How do unread counts work?** Messages from the other participant with `readAt: null`. Opening the thread (`GET /chats/:id/messages`) marks them read.
30. **Do sent messages survive a refresh?** Yes, they are stored in MongoDB. The last 200 messages of a thread load.
31. **Can the other user see my name?** No. They see only your alias.
32. **How do I add typing indicators?** Emit a `typing` event from `ChatWindow` to a handler in `realtime/socket.js`, which relays it to the partner's room with `emitToUser`. Subscribe with `useSocketEvent`.
33. **Can I run multiple backend servers?** Not without the Socket.IO Redis adapter, because rooms live in one process's memory.

**Reminders and peer support**

34. **Do reminders notify me?** No. They are stored and listed only.
35. **Is peer support the same as chat?** No. Peer support only records a pending request and shows an alias. Live anonymous chat is Community → Messages.

**Development**

36. **How do I add a new feature page?** Follow recipe J in `HOW_TO_CHANGE_ANYTHING.md` (model → controller → route → register in `app.js` → api → hook → page → route → nav).
37. **Why is `useApiResource` looping forever?** The `fetcher` or `select` is defined inline, so it changes on every render. Move it to module level.
38. **Why do responses omit a field I added to the model?** Controllers build responses by hand. Add the field to the serialiser.
39. **Why 404 instead of 403 for other people's data?** So the API doesn't reveal that the record exists.
40. **How do I change the colours?** Edit `frontend/src/theme/palette.js` and `theme/index.js`.
41. **Where should business logic go?** In controllers for single-purpose HTTP logic, or in `services/` when REST and the socket (or other callers) share it. Never in route files or `socket.js`.
42. **How do I push a new live event?** `emitToUser(userId, 'event', payload)` on the server and `useSocketEvent('event', handler)` in a React hook.

## 19. Glossary

| Term | Meaning |
|---|---|
| **Alias** | The anonymous public name, `Anonymous_xxxxxx`, derived from a user id with a secret key. |
| **Ack** | Socket.IO acknowledgement callback: the server's reply to a client event. |
| **Conversation / pairKey** | A chat between two users. `pairKey` is the sorted ids joined, which enforces one conversation per pair. |
| **JWT** | JSON Web Token: the signed login token sent as a bearer header. |
| **Layout route** | A React Router route that renders shared UI (navbar or sidebar) around child pages through `<Outlet />`. |
| **Room** | A Socket.IO channel. Each user has a private room, `user:<id>`, that the server emits to. |
| **SPA** | Single-page application. One HTML page, with React handling the routing. |
| **Tone** | A soft background/foreground colour pair in `theme/palette.js` (sage, lavender, peach, neutral). |
| **Unread** | A message from the partner whose `readAt` is `null`. |
