const http = require('http');
const app = require('./app');
const { initSocket } = require('./realtime/socket');
const { connectDB } = require('./config/db');
const env = require('./config/env');

const startServer = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB successfully.');

    const server = http.createServer(app);
    initSocket(server);
    server.listen(env.PORT, () => {
      console.log(`Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    });

    const shutdown = () => {
      console.log('Shutting down gracefully...');
      server.close(() => {
        console.log('Server closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = startServer;
