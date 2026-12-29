const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const chatService = require('../services/chatService');
const { setIO } = require('./emitter');

// Attaches Socket.IO to the HTTP server.
//  - Clients authenticate with the same JWT as the REST API (handshake `auth.token`).
//  - Each user joins a private room `user:<id>`, which the server emits to (see emitter.js).
//  - Client -> server: `message:send` { conversationId, body } with an ack { ok, message | error }.
//  - Server -> client: `message:new`, `chat:read`.
const initSocket = (httpServer) => {
  // Same permissive CORS as the REST API for local development; tighten for production.
  const io = new Server(httpServer, { cors: { origin: true, credentials: true } });

  io.use((socket, next) => {
    try {
      const { userId } = jwt.verify(socket.handshake.auth?.token, env.JWT_SECRET);
      socket.userId = userId;
      next();
    } catch {
      next(new Error('Authentication required'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    socket.on('message:send', async (payload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        const result = await chatService.sendMessage({
          userId: socket.userId,
          conversationId: payload?.conversationId,
          body: payload?.body
        });
        reply(result.error ? { ok: false, error: result.error.message } : { ok: true, message: result.message });
      } catch {
        reply({ ok: false, error: 'Failed to send message' });
      }
    });
  });

  setIO(io);
  return io;
};

module.exports = { initSocket };
