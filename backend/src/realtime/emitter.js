// Holds the Socket.IO server so controllers/services can push events without importing the socket setup.
// Every function is a no-op until initSocket() has run (e.g. in REST-only tests).
let io = null;

const setIO = (instance) => {
  io = instance;
};

const emitToUser = (userId, event, payload) => {
  if (io) io.to(`user:${userId}`).emit(event, payload);
};

module.exports = { setIO, emitToUser };
