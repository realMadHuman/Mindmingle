# Mindmingle Codebase Guide

A file-by-file explanation of the Mindmingle full-stack app (React + Express + MongoDB), covering what each file does and how the pieces fit together.

## 1. Big picture

```
Browser (React SPA, Vite, MUI)
   │  axios, JWT in Authorization header
   ▼
Express API  /api/v1/*   ── routes → validation → controllers → Mongoose models → MongoDB
```

- **Auth:** the user signs up or logs in and receives a JWT (valid 7 days). The frontend stores `token` and `user` in `localStorage`. An axios interceptor attaches the token to every request. A 401 clears the session and redirects to `/login`.
- **Backend layering:** `routes` declare URLs and validation rules. `middleware` handles auth, validation and errors. `controllers` hold business logic. `models` define the MongoDB schemas.
- **Frontend layering:** `api` (HTTP calls), `hooks` (data loading and submit state), `components` (reusable UI), `pages` (screens), `layouts` (page shells), `theme` (design tokens), `constants` and `utils` (shared data and helpers).
- **API base URL:** `VITE_API_BASE_URL`, defaulting to `http://localhost:3000/api/v1`. The backend also mounts the same routes at `/`, as a convenience.

## 2. Repository layout

```
/
├── README.md                  Setup, scripts, endpoint table
├── docs/CODEBASE_GUIDE.md     This file
├── backend/                   Express API
└── frontend/                  React app
```

---

## 3. Backend (`backend/`)

### 3.1 Root files

| File | Purpose |
|---|---|
| `package.json` | Scripts: `start` (node), `dev` (nodemon), `dev:memory` (API on an in-memory MongoDB, no install needed), `test` (jest). Deps: express, mongoose, jsonwebtoken, bcryptjs, express-validator, helmet, cors, morgan, dotenv. |
| `.env.example` | `PORT`, `MONGODB_URI`, `JWT_SECRET`, `NODE_ENV`. Copy to `.env`. |
| `jest.config.js` | Node test environment, 60 s timeout (the first run downloads a MongoDB binary), `forceExit`. |
| `scripts/dev-memory.js` | Starts a `mongodb-memory-server`, sets `MONGODB_URI`, then calls `server.js`'s `startServer()`. Data is lost on exit. |

### 3.2 `src/` entry and config

| File | What it does |
|---|---|
| `server.js` | `startServer()` connects to the DB, then listens on `PORT`. It handles SIGINT/SIGTERM with a graceful shutdown. It only auto-runs when executed directly (`require.main === module`), so tests and `dev-memory` can import it. |
| `app.js` | Builds the Express app: helmet, CORS (permissive for local development), morgan (off in tests), JSON and urlencoded parsers, `/health`, and an `apiRouter` that mounts every route module. The router is mounted at both `/api/v1` and `/`. After the routers it adds a 404 handler and `errorHandler`. **To add a feature, create a route module and register it here.** |
| `config/env.js` | Loads `.env` through dotenv and exports `PORT`, `MONGODB_URI`, `JWT_SECRET` (with a dev fallback) and `NODE_ENV`. |
| `config/db.js` | `connectDB(uri?)` and `disconnectDB()`. Outside the test environment, a connection failure exits the process. |

### 3.3 Middleware (`src/middleware/`)

| File | Role |
|---|---|
| `auth.js` | Requires `Authorization: Bearer <jwt>`. It verifies the token and sets `req.userId` and `req.user`. Otherwise it returns 401 `Authentication required...`. |
| `validate.js` | Reads express-validator results. On failure it returns 400 `{ error: 'Validation failed', details: [msg...] }`. |
| `validateObjectId.js` | `validateObjectId('id')` returns a 400 for malformed Mongo ids, so controllers never see a `CastError`. |
| `errorHandler.js` | Central error handler. Duplicate key becomes 409, Mongoose `ValidationError` becomes 400 with details, JWT errors become 401, and everything else uses `err.statusCode` or 500. |

### 3.4 Models (`src/models/`)

| Model | Fields and notes |
|---|---|
| `User.js` | `name`, unique lowercase `email`, `password`, plus timestamps. A `pre('save')` hook hashes the password with bcrypt (12 rounds) when it changes. `comparePassword()` checks a candidate. `toJSON()` strips the password. |
| `MoodEntry.js` | `userId`, `mood` (enum: Happy, Sad, Anxious, Calm, Angry, Neutral, Excited, Stressed), `notes` (≤500), `date`. |
| `Reminder.js` | `userId`, `exercise`, `frequency` (Daily, Weekly, Weekdays, Weekends), `time` (a string such as "08:00"), `createdAt`. |
| `PeerSupportConnection.js` | `userId`, `anonymousAlias`, `message`, `status` (default "pending"), `createdAt`. |
| `Goal.js` | `userId` (indexed), `title` (≤100), `target` (1–1000), `progress` (≥0), `createdAt`. |
| `Post.js` | Community post: `userId`, `alias`, `body` (≤500), `category` (General, Anxiety, Self-Care, Motivation), `likes[]` (user ids), `createdAt`. `Post.CATEGORIES` is exported for the routes and controllers. |

### 3.5 Routes and controllers

All routes below are under `/api/v1`. "Auth" means JWT is required.

| Route file | Endpoints | Controller logic |
|---|---|---|
| `auth.js` | `POST /auth/signup` (name, email, password ≥ 8), `POST /auth/login` | `authController.js`: signup checks for a duplicate email (409), creates the user and returns `{token, user}`. Login returns 401 `Invalid email or password` for an unknown email or a wrong password, so it does not reveal which one failed. `generateToken` signs `{userId}` for 7 days. |
| `exercises.js` | `GET /mindfulness-exercises` (alias `/exercises`), Auth | `exerciseController.js` returns a static list of 6 exercises (`id`, `title`, `description`, `instructions[]`). |
| `mood.js` | `POST /mood-tracking` (alias `/mood`), `GET /mood-history` (alias `/moods`), Auth | `moodController.js`: validates the mood against the enum and notes ≤ 500. Record returns 201 with the entry. History returns the user's entries, newest first, as `{id, mood, notes, date}`. |
| `reminders.js` | `POST /reminders`, `GET /reminders`, Auth | `reminderController.js`: create validates exercise, frequency and time. List returns the user's reminders, newest first. |
| `peerSupport.js` | `POST /peer-support/connect` (alias `/peer-support`), Auth | `peerSupportController.js` generates a random alias `AnonymousUser_<6 hex>`, stores the connection as "pending" and returns the alias and status. It never returns identity data. |
| `goals.js` | `GET /goals`, `POST /goals`, `POST /goals/:id/progress`, `DELETE /goals/:id`, `GET /achievements`, Auth | `goalController.js`: every query is scoped to `userId`, so one user cannot touch another's goals (they get 404). `incrementProgress` uses an atomic `findOneAndUpdate` with `$expr: progress < target`, so progress is capped without a race. Output includes `completed`. |
| | | `achievementController.js` derives achievements from data and stores nothing. **Mindful Beginner** = at least one mood entry. **3-Day Streak** = streak ≥ 3. **Wellness Champion** = at least one completed goal. `currentStreak()` counts consecutive UTC days with a check-in, ending today or yesterday. |
| `community.js` | `GET /community/posts?category=&q=`, `POST /community/posts`, `POST /community/posts/:id/like`, Auth | `communityController.js`: list returns the newest 50, filtered by category and a case-insensitive search. The search text is regex-escaped, so user input cannot inject patterns. Each post is serialised with `likeCount`, `liked` and `mine`, and never includes `userId`. Create stores a stable alias. `toggleLike` adds or removes the user's id (`$addToSet` / `$pull`). |
| `mobile.js` | `GET /mobile-accessibility` (public) | `mobileController.js` returns a static status JSON. |

**Anonymous chat and mood discovery**

| File | What it does |
|---|---|
| `constants/moods.js` | Single backend list of valid moods, used by `MoodEntry`, `Post` and the mood and community routes. |
| `models/Conversation.js` | Two `participants`, a unique `pairKey` (the two ids sorted and joined, so each pair has one conversation), `lastMessage` and `lastMessageAt` (null until the first message, so empty chats stay out of the inbox). |
| `models/Message.js` | `conversationId`, `senderId`, `body` (≤1000), `readAt` (null = unread). |
| `routes/chats.js` | `POST /chats`, `GET /chats`, `GET /chats/unread-count`, `GET`/`POST /chats/:id/messages`. |
| `services/chatService.js` | `sendMessage()`: the one place messages are validated, saved and pushed live. Both the REST endpoint and the socket handler call it. |
| `realtime/socket.js` | `initSocket(httpServer)` attaches Socket.IO. The handshake must carry the same JWT as the REST API. Each user joins a private room `user:<id>`. The `message:send` event (with an ack) calls `chatService.sendMessage`. |
| `realtime/emitter.js` | Holds the socket server so services and controllers can call `emitToUser(userId, event, payload)` without importing the socket setup. It does nothing until the socket is initialised (so REST-only tests work). |
| `server.js` | Creates an `http.Server` around the Express app and calls `initSocket`. |
| Events | Server to client: `message:new` `{conversationId, message, senderAlias?}` (sent to both participants, with `mine` set per recipient, so the sender's other tabs stay in sync) and `chat:read` `{conversationId}` (sent to the reader's tabs). |
| `controllers/chatController.js` | `startChat` finds the post author, rejects chatting with yourself, and upserts the conversation by `pairKey`. A unique-index race is retried. `getConversations` returns partner alias, last message and unread counts. `getMessages` returns 404 unless you are a participant, marks the partner's messages read, and returns the last 200. `sendMessage` stores the message and updates the conversation preview. Only aliases are ever returned. |
| `community` additions | `Post.mood` is required by the route for new posts (old posts may have none). `GET /community/posts?mood=` filters. `GET /community/people?mood=` groups recent posts by author and returns alias, post count and the latest post id. It excludes you and never includes user ids. |

### 3.6 Utilities

`utils/alias.js` has `aliasForUser(userId)`, which computes `Anonymous_` plus the first 6 hex characters of an HMAC-SHA256 of the user id, keyed with `JWT_SECRET`. The same user always gets the same alias, and the alias cannot be traced back to the id.

### 3.7 Tests (`backend/tests/`)

Jest and Supertest run against an in-memory MongoDB (`testHelper.js` provides `connect`, `clear` and `close`). There are 33 tests: `auth`, `exercise`, `mood`, `reminder`, `peerSupport`, `mobile`, `goals` and `community`. The goals and community suites cover auth, ownership isolation, validation, the progress cap, achievements, alias stability, filtering and likes. Run them with `npm test` in `backend/`.

---

## 4. Frontend (`frontend/`)

### 4.1 Root files

| File | Purpose |
|---|---|
| `index.html` | Loads the Google Fonts Lora (headings) and Nunito Sans (body) and mounts `#root`. |
| `vite.config.js` | React plugin, dev port 5173, and the Vitest config (jsdom, globals, `src/tests/setup.js`). |
| `.env.example` | `VITE_API_BASE_URL`. |
| `package.json` | Scripts `dev`, `build`, `preview`, `test`. Deps: React 18, react-router 6, MUI 5, axios, recharts. |

### 4.2 Bootstrapping

| File | Role |
|---|---|
| `src/main.jsx` | Renders `ThemeProvider` → `CssBaseline` → `AuthProvider` → `App`. |
| `src/App.jsx` | Defines the routes with **layout routes**. `PublicLayout` wraps `/`, `/login` and `/signup`. `ProtectedRoute` wraps `AppLayout`, which holds `/dashboard`, `/exercises`, `/mood`, `/goals`, `/community`, `/peer-support` and `/reminders`. Unknown paths redirect to `/`. |
| `src/styles/styles.css` | Global CSS: palette variables, scrollbars, focus rings, the `.chart-scroll-container` helper. |

### 4.3 Auth (`src/context/`, `src/components/ProtectedRoute.jsx`)

- `AuthContext.jsx`: holds `user`, `token`, `isAuthenticated`, `login(user, token)` and `logout()`. It persists both to `localStorage` and listens to the `storage` event, so logging out in one tab logs out the others. `useAuth()` throws if used outside the provider.
- `ProtectedRoute.jsx`: if not authenticated it redirects to `/login` and remembers the original location in `state.from`, so login can send the user back. It renders `children` or an `<Outlet />`.

### 4.4 API layer (`src/api/`)

`axiosClient.js` creates the axios instance (base URL, 10 s timeout) with two interceptors. The request interceptor adds `Bearer <token>`. The response interceptor handles a 401 by clearing `localStorage` and redirecting to `/login` (except on public paths). Every other file is a thin set of functions, one per endpoint, that return `response.data`:

| File | Functions |
|---|---|
| `auth.js` | `signup`, `login` |
| `exercises.js` | `getExercises` |
| `mood.js` | `recordMood`, `getMoodHistory` |
| `reminders.js` | `createReminder`, `getReminders` |
| `peerSupport.js` | `connectPeerSupport` |
| `goals.js` | `getGoals`, `createGoal`, `incrementGoalProgress`, `deleteGoal`, `getAchievements` |
| `community.js` | `getPosts({category,q})`, `createPost`, `toggleLike` |

### 4.5 Hooks (`src/hooks/`)

| Hook | What it does |
|---|---|
| `useApiResource(fetcher, select, fallbackError, params?)` | The core loader. It returns `{items, loading, error, setError, reload, setItems}`. It fetches on mount and again whenever `params` change. `fetcher` and `select` must be module-level, stable references. |
| `useMoodHistory`, `useReminders`, `useExercises`, `useGoals` / `useAchievements`, `useCommunityPosts(filters)` | One-line wrappers that bind `useApiResource` to a specific API call and response key. |
| `useSubmitAction(action, {fallbackError, defaultSuccess, onDone})` | Wraps a form submit. It returns `{submit, loading, error, success, result, clear}`. `submit(payload, resetForm)` runs the action, sets the success message (`data.message` or the default), calls `resetForm`, then awaits `onDone` (usually a list reload). Pages use it for all create/record actions. |
| `useDebouncedValue(value, ms)` | Delays a changing value, used for the community search box. |

**Chat and mood discovery (frontend)**

| File | What it does |
|---|---|
| `api/chats.js`, `api/community.js` (`getPeople`) | HTTP calls for chats and people search. |
| `config.js` | `API_BASE_URL` and `SOCKET_URL` (the API origin), shared by axios and the socket. |
| `realtime/socket.js` | One shared Socket.IO connection per tab. It reads the JWT from `localStorage` on every (re)connect. `connectSocket` and `disconnectSocket` are called by `AppLayout`, so the socket lives only while the user is logged in. |
| `hooks/useSocketEvent.js`, `useSocketStatus.js` | Subscribe to a socket event for a component's lifetime. Report whether the socket is connected. |
| `hooks/useChatMessages.js` | Loads a thread, appends live messages, resyncs on reconnect, and sends over the socket (falls back to REST while offline). |
| `hooks/useConversations.js` | The inbox. It reloads on `message:new`, `chat:read` and `connect`. |
| `hooks/useUnreadCount.js` | Sidebar badge total. It refreshes on socket events and on every navigation. |
| `hooks/useStartChat.js` | Starts a chat from a post id, then navigates to `/messages/:id`. |
| `hooks/useMoodPeople.js` | People who posted with a given mood. |
| `components/MoodPeople.jsx` | The "People feeling X" panel with Chat buttons. |
| `components/ConversationList.jsx`, `ChatWindow.jsx`, `MessageBubble.jsx` | The inbox, the chat pane (Enter sends, Shift+Enter adds a new line) and one message. |
| `pages/MessagesPage.jsx` | Two panes on desktop. On phones it shows the list or the open chat. Routes: `/messages` and `/messages/:conversationId`. |
| `PostComposer`, `PostCard`, `CommunityPage` | The composer requires a mood. Cards show the mood chip and a Chat button (not on your own posts). The page has a mood filter row. |

### 4.6 Theme and constants

- `theme/palette.js`: the colour tokens (sage, lavender, ivory, peach, deep green) and the soft `tones` used by icon badges and chips.
- `theme/index.js`: the MUI theme. It sets the palette, Lora/Nunito typography, pill-shaped buttons, rounded bordered cards and paper, input radius, and chip and alert styling. **To change the look app-wide, edit this file.**
- `constants/moods.js`: the 8 moods with emoji, colours and chart score. The `label` values must match the backend enum. It also derives `MOOD_EMOJIS` and `MOOD_SCORES`.
- `constants/navigation.js`: the sidebar and footer links (`NAV_ITEMS`).
- `constants/reminders.js`: the exercise and frequency options for the reminder form.
- `constants/community.js`: post categories and the max post length.

### 4.7 Utilities (`src/utils/`)

`format.js` has `formatDateTime`, `formatShortDate`, `formatTime` and `getInitials`. `errors.js` has `getErrorMessage(err, fallback)`, which prefers the backend's `error` field, then `err.message`, then the fallback.

### 4.8 Layouts (`src/layouts/`)

- `PublicLayout.jsx`: `PublicNavbar` + the routed page + `Footer`.
- `AppLayout.jsx`: the logged-in shell. On desktop it shows a permanent `Sidebar`. On mobile it shows a top bar with a menu button and a slide-out drawer. It renders the page through `<Outlet />` inside a `Container`, with a crisis-line disclaimer at the bottom.

### 4.9 Components (`src/components/`)

**Layout (`layout/`)**

- `Sidebar.jsx`: the nav links (active-state highlight), the user's initials avatar and name, and Log Out. It exports `SIDEBAR_WIDTH`.
- `PublicNavbar.jsx`: the brand plus Log In/Sign Up, or Dashboard/Log Out when signed in.
- `Footer.jsx`: brand, explore links and the 988 disclaimer.

**Common (`common/`)**: small reusable building blocks.

- `Brand`: logo and wordmark link.
- `IconBadge`: a round or rounded icon holder in a pastel tone.
- `PageHeader`: page title, subtitle and an optional action slot.
- `SectionCard`: a white card with an optional icon, title and action.
- `EmptyState`: icon, title, description and an optional action.
- `PasswordField`: a password input with a show/hide toggle (used on login and sign-up).

**Auth**: `auth/AuthShell.jsx` is the centered card with leaf decoration used by login and sign-up.

**Feedback**: `AlertMessage` shows an error or success alert (a message and a `details[]` list) and renders nothing when empty. `LoadingSpinner` is a centered spinner with a message.

**Feature components**

- `MoodSelector`: the 8-mood tile grid and notes box. It validates that a mood is chosen and calls `onSubmit({mood, notes}, reset)`.
- `MoodTrendChart`: a Recharts line chart with a custom tooltip. It reverses the entries to plot oldest first.
- `MoodHistoryItem`: one check-in row, used by the dashboard and the mood page.
- `ExerciseCard`: a tinted card with a collapsible numbered step list.
- `ReminderForm` and `ReminderItem`: the create form (with validation) and a list row.
- `PeerSupportForm`: the intro message form. After connecting, it shows the alias and status.
- `GoalForm`, `GoalCard`, `AchievementList`: the goal creation form with validation, a goal card with a progress bar plus Log progress and Delete, and the three achievement badges (locked ones are greyed out).
- `PostComposer` and `PostCard`: the community post form (category, 500-character limit) and a post with alias, category chip and a like toggle.

### 4.10 Pages (`src/pages/`)

| Page | Behaviour |
|---|---|
| `LandingPage` | Hero ("A calmer mind, a happier you") with a decorative leaf illustration, the four feature cards, and a sign-up call to action. The buttons change when the user is signed in. |
| `LoginPage` | Validates email and password, calls `login()`, stores the session through `useAuth`, then navigates to the page the user came from (`state.from`) or `/dashboard`. Shows server errors. |
| `SignUpPage` | Validates name, email, password (≥ 8) and confirmation, calls `signup()`, shows a success snackbar and redirects to the dashboard after 1 s. Server `details[]` are listed. |
| `DashboardPage` | Welcome header, a daily reflection quote (picked by day of month), stat cards (check-ins, reminders, practices), quick-action tiles and the last 3 moods. |
| `ExercisesPage` | Loads the exercises into tinted cards, with a Refresh button. |
| `MoodPage` | The `MoodSelector` plus the trend chart and the full history list. Recording a mood reloads the history. |
| `GoalsPage` | Create goals, log progress, delete, and view achievements. Every change reloads both goals and achievements. A spinner only shows on the first load, so lists don't flicker. |
| `CommunityPage` | A composer, a debounced search, category chips and the post list. Likes are applied by swapping in the server's updated post, with no full reload. |
| `PeerSupportPage` | The crisis disclaimer, the anonymous connect form, how matching works, and hotline resources. |
| `RemindersPage` | An info banner (push delivery is not available yet), the create form and the list of reminders. |

### 4.11 Frontend tests (`src/tests/`)

Vitest and Testing Library (15 tests). `setup.js` mocks `matchMedia` and `ResizeObserver` and clears `localStorage` after each test. The test files are `LoginPage`, `SignUpPage`, `ProtectedRoute` and `GoalForm`. Run them with `npm test` in `frontend/`.

---

## 5. Request walk-throughs

**Log a mood**
1. `MoodSelector` collects the mood and notes, then calls `onSubmit`, which is `useSubmitAction(recordMood).submit`.
2. `api/mood.js` sends `POST /mood-tracking`. `axiosClient` adds the JWT.
3. The `mood.js` route runs `auth`, then the validators, then `validate`, then `moodController.recordMood`, which saves a `MoodEntry` and returns 201.
4. `onDone` (`reload`) refetches the history, and the chart and list update.

**Like a community post**
1. `PostCard` calls `onLike(id)`, which calls `toggleLike(id)`.
2. The `POST /community/posts/:id/like` route runs `auth`, then `validateObjectId`, then `communityController.toggleLike`, which adds or removes the user's id and returns the updated post.
3. `CommunityPage` replaces that post in its state.

## 6. How to extend

**New backend feature**
1. Add a model in `models/`, a controller in `controllers/` and a route in `routes/`.
2. Register the route in `app.js`.
3. Write tests in `tests/`.

**New frontend feature**
1. Add `api/<x>.js`.
2. Add a hook with `useApiResource`, plus `useSubmitAction` for writes.
3. Build components and a page, using `PageHeader` and `SectionCard`.
4. Register the route in `App.jsx` and the link in `constants/navigation.js`.

## 7. Known limitations

- Reminders are stored but never delivered (there are no push or browser notifications).
- Peer support records a connection request, but there is no live chat.
- Community posts have likes only. There are no replies, no deleting and no reporting.
- Streaks use UTC days, so they can differ from the user's local day near midnight.
- There is no Settings page, profile editing or account deletion.
