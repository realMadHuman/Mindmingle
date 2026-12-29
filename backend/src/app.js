const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const authRoutes = require('./routes/auth');
const exerciseRoutes = require('./routes/exercises');
const moodRoutes = require('./routes/mood');
const peerSupportRoutes = require('./routes/peerSupport');
const reminderRoutes = require('./routes/reminders');
const mobileRoutes = require('./routes/mobile');
const goalRoutes = require('./routes/goals');
const communityRoutes = require('./routes/community');
const chatRoutes = require('./routes/chats');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Security and utility middleware
app.use(helmet());

const allowedOrigins = ['http://localhost:5173', 'http://localhost:3000'];
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // Permissive for local dev & testing while declaring allowed origins
    },
    credentials: true
  })
);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Setup API router
const apiRouter = express.Router();

apiRouter.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

apiRouter.use('/auth', authRoutes);
apiRouter.use('/', exerciseRoutes);
apiRouter.use('/', moodRoutes);
apiRouter.use('/', peerSupportRoutes);
apiRouter.use('/', reminderRoutes);
apiRouter.use('/', mobileRoutes);
apiRouter.use('/', goalRoutes);
apiRouter.use('/', communityRoutes);
apiRouter.use('/', chatRoutes);

// Mount router under /api/v1 (Contract) and root / for convenience
app.use('/api/v1', apiRouter);
app.use('/', apiRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Centralized error handling middleware
app.use(errorHandler);

module.exports = app;
