# How to Change Anything in Mindmingle

A practical playbook. Find what you want to change in section 1, jump to the recipe, follow the steps, and run the checks in section 8.
For a description of every file, see [CODEBASE_GUIDE.md](CODEBASE_GUIDE.md).

Paths are relative to the repo root. `FE` = `frontend/src`, `BE` = `backend/src`.

---

## 0. Mental model (read this once)

1. **The browser never talks to the database.** React calls the Express API, and the API talks to MongoDB.
2. **Frontend call chain:** `pages/*` → `hooks/*` → `api/*` → axios → backend.
3. **Backend call chain:** `routes/*` (URL + validation rules) → `middleware/*` → `controllers/*` → `models/*`.
4. **Some values live in two places.** The backend validates them and the frontend shows them. If you change one side only, the app breaks (usually with a 400 error). These are the "keep in sync" items, listed in section 2.
5. **Styling is central.** Colours, fonts and radii live in `FE/theme/`. Pages should not hard-code colours, so change the theme first.

---

## 1. "I want to change…" quick map

| I want to change | Go to |
|---|---|
| Colours, fonts, button shape, card radius | `FE/theme/palette.js`, `FE/theme/index.js` (recipe A) |
| App name / logo | `FE/components/common/Brand.jsx`, `frontend/index.html` (`<title>`), `FE/components/layout/Footer.jsx`, `FE/pages/LandingPage.jsx` |
| Landing page text, hero, feature cards | `FE/pages/LandingPage.jsx` (`FEATURES`, `COMMITMENTS`, hero text) |
| Sidebar / footer links | `FE/constants/navigation.js` |
| Dashboard daily quote | `FE/pages/DashboardPage.jsx` → `DAILY_TIPS` |
| Dashboard quick-action tiles | `FE/pages/DashboardPage.jsx` → `QUICK_ACTIONS` |
| The "6 practices" number on the dashboard | `FE/pages/DashboardPage.jsx` (hard-coded `value={6}`) |
| Mindfulness exercises (add/edit text) | `BE/controllers/exerciseController.js` (recipe C) |
| Moods (add/rename/remove) | recipe D |
| Reminder exercises / frequencies | recipe E |
| Community categories | recipe F |
| Password rules, name rules | recipe G |
| Login session length | `BE/controllers/authController.js` → `expiresIn: '7d'` |
| Achievement rules | `BE/controllers/achievementController.js` (recipe H) |
| How many posts the feed returns | `BE/controllers/communityController.js` → `MAX_POSTS` |
| Crisis / disclaimer text (988) | `FE/components/layout/Footer.jsx`, `FE/layouts/AppLayout.jsx`, `FE/pages/PeerSupportPage.jsx`, `FE/pages/RemindersPage.jsx` (info banner) |
| API base URL | `frontend/.env` → `VITE_API_BASE_URL` |
| Backend port / DB / secret | `backend/.env` |
| Add a field to an existing thing | recipe I |
| Add a whole new feature/page | recipe J (full worked example) |
| Page layout / sidebar behaviour | `FE/layouts/AppLayout.jsx`, `FE/components/layout/Sidebar.jsx` |
| Redirect rules for logged-in/out users | `FE/components/ProtectedRoute.jsx`, `FE/App.jsx`, 401 handling in `FE/api/axiosClient.js` |

---

## 2. "Keep in sync" table

If you change a value on one side, change the other. The first column is the source of truth.

| Value | Backend location(s) | Frontend location(s) |
|---|---|---|
| Mood names | `BE/constants/moods.js` (the only backend place; the models and routes import it) | `FE/constants/moods.js` (`label`) |
| Chat message max (1000) | `BE/models/Message.js` **and** `BE/routes/chats.js` | `FE/components/ChatWindow.jsx` (`MAX_MESSAGE_LENGTH`) |
| Reminder frequencies | `BE/models/Reminder.js` enum **and** `BE/routes/reminders.js` `validFrequencies` | `FE/constants/reminders.js` `FREQUENCY_OPTIONS` (`value`) |
| Reminder exercise names | not validated (any non-empty string is accepted) | `FE/constants/reminders.js` `EXERCISE_OPTIONS` |
| Community categories | `BE/models/Post.js` `CATEGORIES` (the route reads it too) | `FE/constants/community.js` `POST_CATEGORIES` |
| Post max length (500) | `BE/models/Post.js` `maxlength` **and** `BE/routes/community.js` `isLength` | `FE/constants/community.js` `MAX_POST_LENGTH` |
| Mood notes max (500) | `BE/models/MoodEntry.js` **and** `BE/routes/mood.js` | `FE/components/MoodSelector.jsx` (two spots: the `500` limit in the handler and `maxLength`) |
| Password min length (8) | `BE/routes/auth.js` | `FE/pages/SignUpPage.jsx` `validate()` and the helper text |
| Goal target limits (1–1000) | `BE/models/Goal.js` **and** `BE/routes/goals.js` | `FE/components/GoalForm.jsx` |
| Goal title max (100) | `BE/models/Goal.js` **and** `BE/routes/goals.js` | `FE/components/GoalForm.jsx` (`maxLength`) |
| Response shapes (`{ goals: [...] }`, etc.) | the controllers | the `select` function in the matching `FE/hooks/*` file |

> **Rule of thumb:** after changing any of these, run the checks in section 8. The backend tests catch most mismatches on the server side.

---

## 3. Recipes: appearance

### A. Change colours, fonts or shapes

1. **Palette:** edit `FE/theme/palette.js`.
   - `colors.*` are the brand colours. `tones.*` are the soft pastel pairs (`bg`, `fg`) used by icon badges, chips and exercise cards.
2. **Theme wiring:** edit `FE/theme/index.js`.
   - `palette.primary.main` is the main button colour. `.dark` is the hover and heading colour. `.light` is the accent used for borders and active nav.
   - `typography.fontFamily` is the body font. `heading()` is the heading font (Lora).
   - `shape.borderRadius` is the base radius. Card and paper radii are set in `components.MuiPaper` and `components.MuiCard`. Button radius (999 = pill) is in `components.MuiButton.root`.
3. **Fonts:** add or change the font in the `<link href="https://fonts.googleapis.com/...">` tag in `frontend/index.html`, then update the family names in `theme/index.js` (`serif`, `sans`). Also update the `font-family` in `FE/styles/styles.css` and the `fontFamily: 'Lora, serif'` strings in `Brand.jsx`, `DashboardPage.jsx` and `LandingPage.jsx`.
4. **Mood tile colours:** `FE/constants/moods.js` (`bg`, `border`).
5. **Chart colours:** `FE/components/MoodTrendChart.jsx` (`stroke`, `dot`, `activeDot`).

> MUI spacing/radius note: a number in `sx={{ borderRadius: 4 }}` means `4 × theme.shape.borderRadius` (here 4 × 14 = 56px). Use a string such as `'16px'` for exact values.

### B. Change text or layout of a page

Open the page in `FE/pages/`. Titles and subtitles are the `title` / `subtitle` props of `<PageHeader>`. Cards are `<SectionCard title="...">`. Grid layout is MUI `<Grid item xs={12} md={6}>`, where `xs` is the width on phones and `md` on desktop, out of 12.

Reusable building blocks (use them instead of writing new styles): `PageHeader`, `SectionCard`, `EmptyState`, `IconBadge`, `AlertMessage`, `LoadingSpinner`, `PasswordField`.

---

## 4. Recipes: content and rules

### C. Add or edit a mindfulness exercise

Edit the `exercisesData` array in `BE/controllers/exerciseController.js`.

```js
{
  id: "7",                                   // unique string
  title: "Mindful Walking",
  description: "One or two sentences shown on the card.",
  instructions: ["Step one", "Step two"]     // shown as the numbered list
}
```

The frontend picks it up automatically (cards tint in a repeating sage / lavender / peach pattern). One test asserts "at least 6 exercises" (`backend/tests/exercise.test.js`), so adding more is safe.

Optionally add the exercise name to `FE/constants/reminders.js` → `EXERCISE_OPTIONS`, so users can set a reminder for it. Also update the hard-coded `6` on the dashboard if you want it accurate.

### D. Add, rename or remove a mood

Do **three** things:

1. `BE/constants/moods.js`: the `MOODS` array. The mood model, the mood route, the community post model and the community routes all read it.
2. (Nothing else on the backend.)
3. `FE/constants/moods.js`: add `{ label, emoji, bg, border, score }`. `score` places it on the chart, from 0.5 (low) to 5.5 (high).
4. If you add a mood with a score, check the Y-axis labels in `FE/components/MoodTrendChart.jsx` (`Y_LABELS`). They only label the integer ticks 1–5.

Notes:
- **Renaming a mood** leaves old database entries with the old name. They would fail validation if re-saved, and the UI shows them with a ✨ fallback emoji. Either migrate the data or keep the old name in the enum.
- Mood tiles are generated from `MOODS`, so no other UI change is needed. The grid is 4 across on desktop, and 8 moods fill 2 rows.
- Update `backend/tests/mood.test.js` if a test names the changed mood.

### E. Reminder options

- **Exercise dropdown:** edit `EXERCISE_OPTIONS` in `FE/constants/reminders.js`. The backend accepts any non-empty string, so there is nothing else to change.
- **Frequencies:** add the value in `BE/models/Reminder.js` (enum), `BE/routes/reminders.js` (`validFrequencies`) and `FE/constants/reminders.js` (`FREQUENCY_OPTIONS`: `value` must match the backend, `label` is what the user sees).
- **Actually sending notifications** does not exist yet (see section 9).

### F. Community categories

1. `BE/models/Post.js`: edit `CATEGORIES`. The route validation and filter read this array automatically.
2. `FE/constants/community.js`: edit `POST_CATEGORIES`. The composer dropdown and the filter chips update automatically.

### G. Change password or name rules

- **Password length:** `BE/routes/auth.js` (`isLength({ min: 8 })` and its message) **and** `FE/pages/SignUpPage.jsx` (the `formData.password.length < 8` check, the error text and the helper text "Must be at least 8 characters"). Update `frontend/src/tests/SignUpPage.test.jsx` if it asserts the message.
- **Name length:** only the frontend enforces ≥ 2 characters (`SignUpPage.jsx`). The backend only requires non-empty.
- **Login rules:** login validation is in `FE/pages/LoginPage.jsx` and `BE/routes/auth.js`.
- **Hash cost:** `bcrypt.genSalt(12)` in `BE/models/User.js`. Higher is slower and safer.

### H. Achievements

All logic is in `BE/controllers/achievementController.js`. It returns an `achievements` array of `{id, title, description, unlocked}`.

- **Change a threshold:** edit the `unlocked:` expression, for example `streak >= 7` (and update the title and description).
- **Add one:** push another object into the array. In `FE/components/AchievementList.jsx`, add its `id` to `ICONS` and `TONES` (otherwise it falls back to a star icon and the sage tone).
- Achievements are computed on every request and not stored. This is cheap now, but if it gets slow, move it to a stored model.

---

## 5. Recipes: data model and API

### I. Add a field to an existing feature (example: a "title" on mood entries)

Work from the bottom up:

1. **Model** `BE/models/MoodEntry.js`: add `title: { type: String, trim: true, maxlength: 80, default: '' }`.
2. **Validation** `BE/routes/mood.js`: add `body('title').optional().isLength({ max: 80 }).withMessage('Title cannot exceed 80 characters')`.
3. **Controller** `BE/controllers/moodController.js`: read `title` from `req.body`, pass it to `new MoodEntry({... title ...})`, and include it in **both** serialised outputs (`recordMood` and `getMoodHistory`). Responses are built field by field, so a new field does not appear unless you add it.
4. **API** `FE/api/mood.js`: send it, for example `recordMood({ mood, notes, title })` and `post('/mood-tracking', { mood, notes, title })`.
5. **Form** `FE/components/MoodSelector.jsx`: add the input, hold it in state, and pass it in the `onSubmit({...})` call. Clear it in the reset callback.
6. **Display** `FE/components/MoodHistoryItem.jsx` (used by both the dashboard and the mood page): render `entry.title`.
7. Add or extend a backend test.

Existing rows do not have the new field. Give it a `default`, or handle `undefined` in the UI.

### J. Add a whole new feature: worked example "Journal"

A private journal: write entries, list them, delete them. Follow the same recipe for anything new.

#### Backend

**1. Model** `BE/models/JournalEntry.js`

```js
const mongoose = require('mongoose');

const journalEntrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, trim: true, maxlength: [100, 'Title cannot exceed 100 characters'], default: '' },
  body: { type: String, required: [true, 'Entry is required'], trim: true, maxlength: [5000, 'Entry cannot exceed 5000 characters'] },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('JournalEntry', journalEntrySchema);
```

**2. Controller** `BE/controllers/journalController.js`. Always filter by `req.userId` so users only see their own data.

```js
const JournalEntry = require('../models/JournalEntry');

const format = (e) => ({ id: e._id.toString(), title: e.title, body: e.body, createdAt: e.createdAt.toISOString() });

const getEntries = async (req, res, next) => {
  try {
    const entries = await JournalEntry.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.status(200).json({ entries: entries.map(format) });
  } catch (err) { next(err); }
};

const createEntry = async (req, res, next) => {
  try {
    const entry = await JournalEntry.create({ userId: req.userId, title: req.body.title, body: req.body.body });
    res.status(201).json({ message: 'Entry saved successfully', entry: format(entry) });
  } catch (err) { next(err); }
};

const deleteEntry = async (req, res, next) => {
  try {
    const result = await JournalEntry.deleteOne({ _id: req.params.id, userId: req.userId });
    if (!result.deletedCount) return res.status(404).json({ error: 'Entry not found' });
    res.status(200).json({ message: 'Entry deleted successfully' });
  } catch (err) { next(err); }
};

module.exports = { getEntries, createEntry, deleteEntry };
```

**3. Route** `BE/routes/journal.js`

```js
const express = require('express');
const { body } = require('express-validator');
const journalController = require('../controllers/journalController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.get('/journal', auth, journalController.getEntries);
router.post(
  '/journal',
  auth,
  [
    body('body').trim().notEmpty().withMessage('Entry is required').isLength({ max: 5000 }).withMessage('Entry cannot exceed 5000 characters'),
    body('title').optional().isLength({ max: 100 }).withMessage('Title cannot exceed 100 characters')
  ],
  validate,
  journalController.createEntry
);
router.delete('/journal/:id', auth, validateObjectId(), journalController.deleteEntry);

module.exports = router;
```

**4. Register** in `BE/app.js`: add `const journalRoutes = require('./routes/journal');` with the other requires, and `apiRouter.use('/', journalRoutes);` with the other `apiRouter.use` lines.

**5. Test** `backend/tests/journal.test.js`. Copy `goals.test.js` as a template: sign up two users, check 401 without a token, create, list, delete, and that user B cannot delete user A's entry (404).

#### Frontend

**6. API** `FE/api/journal.js`

```js
import axiosClient from './axiosClient';

export const getEntries = async () => (await axiosClient.get('/journal')).data;
export const createEntry = async ({ title, body }) => (await axiosClient.post('/journal', { title, body })).data;
export const deleteEntry = async (id) => (await axiosClient.delete(`/journal/${id}`)).data;
```

**7. Hook** `FE/hooks/useJournal.js`

```js
import { getEntries } from '../api/journal';
import useApiResource from './useApiResource';

const select = (data) => data.entries;

export default function useJournal() {
  return useApiResource(getEntries, select, 'Failed to load journal entries.');
}
```

`getEntries` and `select` must live at module level, as above. Defining them inside the hook would cause an infinite reload loop.

**8. Page** `FE/pages/JournalPage.jsx`

```jsx
import React, { useState } from 'react';
import { Box, Button, Stack, TextField, Typography, IconButton } from '@mui/material';
import MenuBookIcon from '@mui/icons-material/MenuBookOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { createEntry, deleteEntry } from '../api/journal';
import useJournal from '../hooks/useJournal';
import useSubmitAction from '../hooks/useSubmitAction';
import AlertMessage from '../components/AlertMessage';
import PageHeader from '../components/common/PageHeader';
import SectionCard from '../components/common/SectionCard';
import EmptyState from '../components/common/EmptyState';
import { formatDateTime } from '../utils/format';

const JournalPage = () => {
  const journal = useJournal();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const create = useSubmitAction(createEntry, {
    fallbackError: 'Failed to save entry.',
    defaultSuccess: 'Entry saved!',
    onDone: journal.reload,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    create.submit({ title: title.trim(), body: body.trim() }, () => { setTitle(''); setBody(''); });
  };

  const handleDelete = async (id) => {
    await deleteEntry(id);
    journal.reload();
  };

  return (
    <>
      <PageHeader title="Journal" subtitle="A private place for your thoughts." />
      <SectionCard title="New entry" sx={{ mb: 3, height: 'auto' }}>
        <AlertMessage severity="error" message={create.error} onClose={create.clear} />
        <AlertMessage severity="success" message={create.success} onClose={create.clear} />
        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'grid', gap: 2 }}>
          <TextField label="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
          <TextField label="Entry" multiline rows={4} value={body} onChange={(e) => setBody(e.target.value)} />
          <Button type="submit" variant="contained" disabled={create.loading} sx={{ justifySelf: 'start' }}>Save entry</Button>
        </Box>
      </SectionCard>

      <SectionCard title="Your entries" Icon={MenuBookIcon}>
        <AlertMessage severity="error" message={journal.error} onClose={() => journal.setError('')} />
        {journal.items.length === 0 && !journal.loading ? (
          <EmptyState Icon={MenuBookIcon} title="No entries yet." />
        ) : (
          <Stack spacing={2}>
            {journal.items.map((e) => (
              <Box key={e.id} sx={{ p: 2, borderRadius: '16px', backgroundColor: 'background.default' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{e.title || 'Untitled'}</Typography>
                  <IconButton aria-label="delete entry" onClick={() => handleDelete(e.id)}><DeleteOutlineIcon /></IconButton>
                </Box>
                <Typography variant="caption" color="text.secondary">{formatDateTime(e.createdAt)}</Typography>
                <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>{e.body}</Typography>
              </Box>
            ))}
          </Stack>
        )}
      </SectionCard>
    </>
  );
};

export default JournalPage;
```

**9. Route** `FE/App.jsx`: add `import JournalPage from './pages/JournalPage';` and, inside the protected `AppLayout` group, `<Route path="/journal" element={<JournalPage />} />`.

**10. Nav link** `FE/constants/navigation.js`: add `{ label: 'Journal', path: '/journal', Icon: MenuBookIcon }` (import the icon from `@mui/icons-material/MenuBookOutlined`). The sidebar and footer pick it up automatically.

Done. Restart the backend (nodemon does it automatically with `npm run dev`), and the page appears in the sidebar.

#### New feature checklist
- [ ] Model (filtered by `userId` in every query)
- [ ] Validation in the route, using `validate`
- [ ] Controller returns explicit shapes, with no `userId` or password leakage
- [ ] Registered in `BE/app.js`
- [ ] Backend test file
- [ ] `FE/api` → `FE/hooks` → page → route in `App.jsx` → nav entry
- [ ] Constants shared with the backend are listed in section 2 if you added any

### K. Add a new endpoint to an existing feature

1. Add the controller function, and export it in `module.exports`.
2. Add `router.<method>(path, auth, [rules], validate, controller.fn)` in the route file. Add `validateObjectId()` when the path has `:id`.
3. Add the function in `FE/api/<feature>.js`.
4. Call it from the page, using `useSubmitAction` (writes) or `useApiResource` (reads).

---

### L. Anonymous chat and mood discovery

- **How real-time works:** chat uses Socket.IO. The browser keeps one connection while logged in (`FE/realtime/socket.js`, connected by `AppLayout`). Sending goes through `message:send` with an ack. The server pushes `message:new` to both participants and `chat:read` to the reader's tabs. History is still loaded over REST (`GET /chats/:id/messages`). If the socket is down, sending falls back to the REST endpoint, and everything resyncs on reconnect.
- **Add a new live event:** emit it from a service or controller with `emitToUser(userId, 'event:name', payload)` (`BE/realtime/emitter.js`), then subscribe in a hook with `useSocketEvent('event:name', handler)`.
- **Add a client-to-server event:** add a `socket.on('x', ...)` handler in `BE/realtime/socket.js` that calls a service function. Never put business logic in the socket file.
- **Socket URL:** derived from `VITE_API_BASE_URL` (its origin). Behind a proxy, make sure WebSocket upgrades are allowed on the same host.
- **Socket CORS:** `BE/realtime/socket.js` uses `origin: true` (any origin), like the REST CORS. Set it to your real domain before deploying.
- **Message length:** see the sync table.
- **How many messages load:** `MAX_MESSAGES` (200) in `BE/controllers/chatController.js`.
- **How many people show for a mood:** `MAX_PEOPLE` (20) in `BE/controllers/communityController.js`.
- **Who can chat with whom:** `startChat` in `chatController.js`. This is where to add rules such as blocking a user, limiting new chats, or requiring consent before the first message.
- **Anonymity rule:** never return `userId`, `participants`, `senderId`, name or email from chat or people endpoints. Only `aliasForUser(id)`. The tests (`chats.test.js`, `community.test.js`) assert this, so keep them green.
- **Make mood optional on posts:** remove the `body('mood')...` line in `BE/routes/community.js` and the mood check in `FE/components/PostComposer.jsx`. Chat and filtering still work for posts that have a mood.

## 6. Recipes: configuration and infrastructure

### Environment variables

| File | Variable | Meaning |
|---|---|---|
| `backend/.env` | `PORT` | API port (default 3000) |
| | `MONGODB_URI` | Mongo connection string |
| | `JWT_SECRET` | Signs login tokens and the community aliases. **Set a long random value in production.** The built-in default is for development only. Changing it logs everyone out and changes every community alias. |
| | `NODE_ENV` | `development`, `production` or `test` |
| `frontend/.env` | `VITE_API_BASE_URL` | Where the frontend sends API calls. It is baked in at build time, so rebuild after changing it. |

### Run locally

```powershell
# Option 1: with MongoDB installed
cd backend; copy .env.example .env; npm install; npm run dev
# Option 2: no MongoDB, throwaway in-memory database
cd backend; npm install; npm run dev:memory
# Frontend (second terminal)
cd frontend; copy .env.example .env; npm install; npm run dev
```

Frontend: http://localhost:5173. API: http://localhost:3000/api/v1.

### Change ports

- API: `PORT` in `backend/.env`. Then update `VITE_API_BASE_URL` to match.
- Frontend dev server: `server.port` in `frontend/vite.config.js`.

### CORS

`BE/app.js` currently lets **every** origin through (the callback returns `true` in both branches). Before deploying, change the fallback `return callback(null, true)` to `return callback(new Error('Not allowed by CORS'))` and put your real domain in `allowedOrigins`.

### Use a different database

Change `MONGODB_URI`. Any MongoDB (Atlas, local, Docker) works. Nothing else in the code needs to change.

### Deploy checklist

1. Backend: set `NODE_ENV=production`, a strong `JWT_SECRET`, and a real `MONGODB_URI`. Start it with `npm start`.
2. Tighten CORS (above).
3. Frontend: set `VITE_API_BASE_URL` to the public API URL, then run `npm run build`. Serve `frontend/dist/` as static files.
4. Configure the static host to serve `index.html` for unknown paths, so a refresh on `/dashboard` doesn't give a 404 (an SPA fallback).
5. Use HTTPS. Tokens are sent in headers and kept in `localStorage`.

---

## 7. Understanding the key patterns (so you can modify them safely)

### `useApiResource(fetcher, select, fallbackError, params?)`
Loads a list. `fetcher(params)` is called on mount and whenever `params` change (compared by JSON). `select(response)` extracts the array.
- `fetcher` and `select` **must be stable** (module-level). Inline functions cause an endless refetch loop.
- It returns `items, loading, error, setError, reload, setItems`. Use `reload()` after a change. Use `setItems(prev => ...)` for instant UI updates without refetching (the community feed does this for likes).
- `loading` is `true` during every reload. If you don't want a spinner flash on refresh, show the spinner only when `loading && items.length === 0` (Goals and Community do this).

### `useSubmitAction(action, { fallbackError, defaultSuccess, onDone })`
Wraps a write. `submit(payload, resetForm)` runs `action(payload)`, then the success message, then `resetForm()`, then `onDone()`. It returns `{ loading, error, success, result, clear }`.
- Forms receive `onSubmit={x.submit}` and call `onSubmit(payload, resetCallback)`. The reset callback only runs on success, so a failed submit keeps what the user typed.
- `result` holds the last response (peer support uses it to show the alias).

### The 401 flow
Token missing or expired → API returns 401 → `axiosClient` clears `localStorage` and redirects to `/login`. Auth routes themselves return 401 for a wrong password, and the interceptor deliberately does not redirect on public paths, so the login form can show its error.

### Layout routes
`App.jsx` nests routes under layouts: `PublicLayout` (navbar and footer) and `ProtectedRoute` → `AppLayout` (sidebar). A new page appears inside the right shell just by choosing which group you place it in.

### Ownership rule (backend)
Every query on user data includes `userId: req.userId` (see `goalController.js`). Never look up a record by `_id` alone. Return 404, not 403, for other users' records.

### Response-shape rule (backend)
Controllers build responses field by field. Never return a raw Mongoose document (it would leak `userId`, `__v` and so on).

---

## 8. Checks to run after every change

```powershell
# Backend tests (first run downloads a test MongoDB, about 500 MB)
cd backend; npm test
# Frontend tests
cd frontend; npm test
# Frontend production build (catches broken imports)
cd frontend; npm run build
```

Manual smoke test: sign up → log a mood → create a goal and log progress → post in Community → set a reminder → refresh a protected page (you should stay logged in) → log out.

### Git habit
```powershell
git checkout -b my-change     # work on a branch
git add -A; git commit -m "Describe the change"
```
Commit before experimenting. `git restore <file>` undoes uncommitted edits to a file, and `git revert <commit>` undoes a commit safely.

---

## 9. Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Page shows an error banner such as "Network Error" | The backend isn't running, or `VITE_API_BASE_URL` is wrong. Open `http://localhost:3000/health`. It should return `{"status":"ok"}`. |
| Constant redirect to `/login` | The token is invalid or expired, or `JWT_SECRET` changed. Log in again. |
| 400 "Validation failed" with details | A frontend/backend rule mismatch (section 2) or a bad value. The `details` array names the field. |
| A new mood or frequency is rejected | You updated only the frontend. Update both backend places (section 2). |
| New field doesn't show in the UI | The controller builds responses by hand. Add the field to the serialiser (recipe I, step 3). |
| Page keeps flickering or reloading forever | An inline `fetcher` or `select` passed to `useApiResource`. Move it to module level. |
| New page shows 404 / redirects home | The route is missing in `App.jsx`, or it's outside the right layout group. |
| New page works but isn't in the sidebar | Add it to `FE/constants/navigation.js`. |
| Backend tests hang the first time | The test MongoDB binary is downloading. Wait and re-run. |
| `E11000 duplicate key` / "Email already in use" | The email already exists. Use another one (or drop the dev database). |
| Colours don't change after editing a page | The colour is hard-coded in that file. Search for the hex value and replace it with a theme colour (`'primary.main'`, etc.). |
| Dev data vanished | You used `npm run dev:memory`, which is wiped on exit. Use a real `MONGODB_URI` to keep data. |

---

## 10. Known gaps (good next projects)

- **Notifications:** reminders are saved but never sent. This needs a scheduler (for example `node-cron`) plus email or web push.
- **Chat upgrades:** typing and "seen" indicators, rate-limiting sends, blocking and reporting, and deleting a conversation. A single Node process is assumed. To run several instances, add the Socket.IO Redis adapter.
- **Peer support page:** it still only stores a request. It could be merged with the new chat.
- **Community:** replies, deleting your own posts and reporting.
- **Settings and profile:** edit name or password, delete account (the wireframe's Settings page).
- **Security hardening:** rate-limit the auth routes (for example `express-rate-limit`), tighten CORS, and consider httpOnly cookies instead of `localStorage` tokens.
- **Bundle size:** the production JS is about 900 KB. Use route-level `React.lazy` to split it.
- **Timezones:** streaks are counted in UTC days.
