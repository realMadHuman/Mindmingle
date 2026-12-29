# Mindmingle 🧠

**Your mental wellness companion** — A full-stack MERN application for mindfulness, mood tracking, anonymous peer support, and wellness reminders.

---

> 📚 Docs: **[Complete project guide](docs/PROJECT_GUIDE.md)** (start here: features, architecture, API, data model, FAQ) · [Codebase guide](docs/CODEBASE_GUIDE.md) (what every file does) · [How to change anything](docs/HOW_TO_CHANGE_ANYTHING.md) (recipes, keep-in-sync table, troubleshooting)

## 🌟 Features

| Feature | Status |
|---|---|
| User Sign Up & Login (JWT) | ✅ Complete |
| Mindfulness Exercises (6 exercises) | ✅ Complete |
| Mood Tracking & History | ✅ Complete |
| Recharts Mood Trend Visualization | ✅ Complete |
| Anonymous Peer Support | ✅ Complete |
| Wellness Reminders | ✅ Complete |
| Goals, progress & achievements | ✅ Complete |
| Anonymous community feed (post with mood, filter, search, like) | ✅ Complete |
| Find people by mood + anonymous 1:1 chat (real-time over Socket.IO) | ✅ Complete |
| Mobile Responsive (all pages) | ✅ Complete |
| Protected Routes | ✅ Complete |
| Backend API Tests (Jest/Supertest) | ✅ Complete |
| Frontend Tests (Vitest/RTL) | ✅ Complete |

---

## 🛠️ Technology Stack

### Backend
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB + Mongoose
- **Auth:** JWT (jsonwebtoken) + bcryptjs
- **Validation:** express-validator
- **Security:** helmet, cors
- **Logging:** morgan
- **Testing:** Jest + Supertest + mongodb-memory-server

### Frontend
- **Framework:** React 18 + Vite
- **Routing:** React Router v6
- **UI Library:** Material UI v5 (MUI)
- **HTTP Client:** Axios
- **Charts:** Recharts
- **Testing:** Vitest + Testing Library

---

## 📁 Project Structure

```
mindmingle_18/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js            # MongoDB connection
│   │   │   └── env.js           # Environment variables
│   │   ├── models/
│   │   │   ├── User.js          # User schema (bcrypt pre-save)
│   │   │   ├── MoodEntry.js     # Mood tracking schema
│   │   │   ├── Reminder.js      # Reminders schema
│   │   │   └── PeerSupportConnection.js
│   │   ├── middleware/
│   │   │   ├── auth.js          # JWT verification
│   │   │   ├── validate.js      # express-validator error handler
│   │   │   └── errorHandler.js  # Centralized error handler
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── exerciseController.js
│   │   │   ├── moodController.js
│   │   │   ├── peerSupportController.js
│   │   │   ├── reminderController.js
│   │   │   └── mobileController.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── exercises.js
│   │   │   ├── mood.js
│   │   │   ├── peerSupport.js
│   │   │   ├── reminders.js
│   │   │   └── mobile.js
│   │   ├── app.js               # Express app setup
│   │   └── server.js            # Server entry point
│   ├── tests/
│   │   ├── testHelper.js        # MongoDB Memory Server helpers
│   │   ├── auth.test.js
│   │   ├── mood.test.js
│   │   ├── reminder.test.js
│   │   ├── peerSupport.test.js
│   │   ├── exercise.test.js
│   │   └── mobile.test.js
│   ├── .env                     # Local env (not committed)
│   ├── .env.example             # Template
│   ├── .gitignore
│   ├── jest.config.js
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── api/
    │   │   ├── axiosClient.js   # Axios instance + interceptors
    │   │   ├── auth.js
    │   │   ├── exercises.js
    │   │   ├── mood.js
    │   │   ├── peerSupport.js
    │   │   └── reminders.js
    │   ├── context/
    │   │   └── AuthContext.jsx  # Auth state + hooks
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── ProtectedRoute.jsx
    │   │   ├── LoadingSpinner.jsx
    │   │   ├── AlertMessage.jsx
    │   │   ├── ExerciseCard.jsx
    │   │   ├── MoodSelector.jsx
    │   │   ├── ReminderForm.jsx
    │   │   └── PeerSupportForm.jsx
    │   ├── pages/
    │   │   ├── LandingPage.jsx
    │   │   ├── SignUpPage.jsx
    │   │   ├── LoginPage.jsx
    │   │   ├── DashboardPage.jsx
    │   │   ├── ExercisesPage.jsx
    │   │   ├── MoodPage.jsx
    │   │   ├── PeerSupportPage.jsx
    │   │   └── RemindersPage.jsx
    │   ├── styles/
    │   │   └── styles.css
    │   ├── theme.js             # MUI custom theme
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env
    ├── .env.example
    ├── .gitignore
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## ⚙️ Prerequisites

- **Node.js** v18 or higher — [Download](https://nodejs.org/)
- **npm** v9 or higher (included with Node.js)
- **MongoDB** v6 or higher
  - Option A: [Install MongoDB locally](https://www.mongodb.com/try/download/community)
  - Option B: [MongoDB Atlas free cluster](https://www.mongodb.com/atlas)

---

## 🚀 Installation & Setup

### 1. MongoDB Setup

#### Local MongoDB
```bash
# Windows: Start MongoDB service
net start MongoDB

# Or run directly
mongod --dbpath C:\data\db
```

#### MongoDB Atlas (Cloud)
1. Create a free account at [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a new cluster (free tier)
3. Add your IP address to the IP Access List
4. Create a database user
5. Get your connection string: `mongodb+srv://<user>:<password>@cluster.mongodb.net/mindmingle`

### 2. Backend Setup

```bash
cd mindmingle_18/backend

# Install dependencies
npm install

# Create environment file
copy .env.example .env
```

Edit `backend/.env`:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/mindmingle
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
NODE_ENV=development
```

### 3. Frontend Setup

```bash
cd mindmingle_18/frontend

# Install dependencies
npm install
```

The `frontend/.env` is already configured:
```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

---

## ▶️ Running the Application

### Start Backend (Terminal 1)
```bash
cd mindmingle_18/backend
npm run dev         # Development with auto-reload (nodemon)
# OR
npm start           # Production start
```
Backend runs on: **http://localhost:3000**

> No MongoDB installed? Run `npm run dev:memory` in `backend/` instead: it starts the API on a throwaway in-memory database.

### Start Frontend (Terminal 2)
```bash
cd mindmingle_18/frontend
npm run dev
```
Frontend runs on: **http://localhost:5173**

Open your browser to **http://localhost:5173**

---

## 🧪 Running Tests

### Backend Tests (Jest + Supertest + MongoDB Memory Server)
```bash
cd mindmingle_18/backend
npm test
```

Tests run against an in-memory MongoDB — no real database connection required.

**Test coverage:**
- `auth.test.js` — signup (valid, duplicate, missing name, invalid email), login (valid, wrong password, non-existent)
- `mood.test.js` — record mood (auth/unauth), mood history (user isolation)
- `reminder.test.js` — create (valid, missing fields), list reminders
- `peerSupport.test.js` — connect (anonymous alias, no identity exposure)
- `exercise.test.js` — list exercises (auth required, returns 6+)
- `mobile.test.js` — mobile accessibility endpoint, health check

### Frontend Tests (Vitest + Testing Library)
```bash
cd mindmingle_18/frontend
npm test
```

**Test coverage:**
- `SignUpPage.test.jsx` — form rendering, validation, success/error states
- `LoginPage.test.jsx` — form rendering, validation, error handling
- `ProtectedRoute.test.jsx` — unauthenticated redirect, authenticated rendering

---

## 📡 API Endpoints

**Base URL:** `http://localhost:3000/api/v1`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/signup` | Public | Register new user → 201 |
| POST | `/auth/login` | Public | Login → 200 + JWT |
| GET | `/mindfulness-exercises` | JWT | List 6 exercises → 200 |
| POST | `/mood-tracking` | JWT | Record mood → 201 |
| GET | `/mood-history` | JWT | Get user's mood history → 200 |
| POST | `/peer-support/connect` | JWT | Initiate anonymous connection → 200 |
| GET | `/goals` | JWT | List own goals → 200 |
| POST | `/goals` | JWT | Create goal `{title, target}` → 201 |
| POST | `/goals/:id/progress` | JWT | Add 1 progress (capped at target) → 200 |
| DELETE | `/goals/:id` | JWT | Delete own goal → 200 |
| GET | `/achievements` | JWT | Derived achievements + mood streak → 200 |
| GET | `/community/posts?category=&q=` | JWT | List anonymous posts (newest first, max 50) → 200 |
| POST | `/community/posts` | JWT | Share post `{body, category}` → 201 |
| POST | `/community/posts/:id/like` | JWT | Toggle like → 200 |
| GET | `/community/people?mood=` | JWT | Aliases of recent posters with that mood → 200 |
| POST | `/chats` | JWT | Start/reopen 1:1 chat with a post's author `{postId}` → 200 |
| GET | `/chats` | JWT | My conversations (alias, last message, unread) → 200 |
| GET | `/chats/unread-count` | JWT | Total unread messages → 200 |
| GET | `/chats/:id/messages` | JWT | Thread (marks partner's messages read) → 200 |
| POST | `/chats/:id/messages` | JWT | Send message `{body}` → 201 (REST fallback; the app sends over the socket) |
| WS | `message:send` → ack | JWT (handshake `auth.token`) | Send message in real time |
| WS | `message:new`, `chat:read` | | Server events pushed to the user's private room |
| POST | `/reminders` | JWT | Create reminder → 201 |
| GET | `/reminders` | JWT | List user's reminders → 200 |
| GET | `/mobile-accessibility` | Public | Mobile support status → 200 |
| GET | `/health` | Public | Health check → 200 |

### Authentication
All protected endpoints require:
```
Authorization: Bearer <jwt_token>
```

### Example Requests

**Sign Up**
```bash
curl -X POST http://localhost:3000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"securepass123"}'
```

**Record Mood**
```bash
curl -X POST http://localhost:3000/api/v1/mood-tracking \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"mood":"Calm","notes":"Feeling peaceful after meditation"}'
```

**Create Reminder**
```bash
curl -X POST http://localhost:3000/api/v1/reminders \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"exercise":"Deep Breathing Exercise","frequency":"Daily","time":"08:00 AM"}'
```

---

## 🎨 Design System

| Token | Value | Usage |
|---|---|---|
| Sage (primary light) | `#A7C4A0` | Accents, active nav, borders |
| Green (primary) | `#4F7A5C` | Buttons, links |
| Deep Green | `#2F4F3E` | Headings, hover |
| Lavender | `#D8C4F0` | Secondary surfaces |
| Peach | `#F6D9C6` | Highlights |
| Ivory | `#FAF7F0` | Page background |
| Fonts | Lora (headings), Nunito Sans (body) | |

Tokens live in `frontend/src/theme/`.

---

## ⚠️ Known Limitations

1. **Social Login (Google/Facebook):** Not implemented — no OAuth credentials provided in project requirements.
2. **Push/Email Reminders:** Reminders are saved to the database but are **not delivered** as push notifications or emails. This is clearly disclosed in the UI.
3. **Real-time Peer Chat:** No WebSocket/real-time chat API is documented. The peer support feature initiates an anonymous connection and returns an alias. Full chat functionality would require additional infrastructure.
4. **Peer Matching:** No matching algorithm is documented. Connection queues anonymously with a pending status.

---

## 🔒 Security Notes

- Passwords are hashed with bcryptjs (12 salt rounds) — never stored in plain text
- JWT tokens expire after 7 days
- Password field is excluded from all API responses via Mongoose `toJSON`
- CORS is configured to allow only `localhost:5173` and `localhost:3000`
- Helmet.js sets secure HTTP headers
- Never commit `.env` files to version control

---

## 🧭 Manual Testing Guide

1. Open **http://localhost:5173**
2. Click **"Get Started Free"** → complete sign-up form
3. You'll be redirected to the **Dashboard**
4. Navigate to **Exercises** → click "View Instructions" on any card
5. Navigate to **Mood** → select a mood → add notes → submit → view chart
6. Navigate to **Peer Support** → read disclaimer → click "Connect Anonymously"
7. Navigate to **Reminders** → select exercise + frequency + time → save
8. Test on mobile: resize browser to < 600px width — all layouts adapt
9. Click **Logout** → verify you're redirected to landing page
10. Try accessing **/dashboard** directly when logged out → redirected to **/login**
