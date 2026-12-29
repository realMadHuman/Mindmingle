const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { aliasForUser } = require('../utils/alias');
const { emitToUser } = require('../realtime/emitter');

const MAX_MESSAGE_LENGTH = 1000;

const partnerId = (conversation, userId) => conversation.participants.find((id) => id.toString() !== String(userId));
const findMine = (id, userId) => Conversation.findOne({ _id: id, participants: userId });

// Shared by the REST endpoint and the socket handler. Resolves to { message } or { error: { status, message } }.
// On success both participants are notified in real time (the sender's other tabs included).
const sendMessage = async ({ userId, conversationId, body }) => {
  const text = typeof body === 'string' ? body.trim() : '';
  if (!text) return { error: { status: 400, message: 'Message is required' } };
  if (text.length > MAX_MESSAGE_LENGTH) {
    return { error: { status: 400, message: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters` } };
  }
  if (!mongoose.isValidObjectId(conversationId)) {
    return { error: { status: 404, message: 'Conversation not found' } };
  }

  const conversation = await findMine(conversationId, userId);
  if (!conversation) return { error: { status: 404, message: 'Conversation not found' } };

  const saved = await Message.create({ conversationId: conversation._id, senderId: userId, body: text });
  await Conversation.updateOne(
    { _id: conversation._id },
    { $set: { lastMessage: saved.body.slice(0, 100), lastMessageAt: saved.createdAt } }
  );

  const toMessage = (mine) => ({ id: saved._id.toString(), body: saved.body, mine, createdAt: saved.createdAt.toISOString() });
  const cid = conversation._id.toString();
  emitToUser(userId, 'message:new', { conversationId: cid, message: toMessage(true) });
  emitToUser(partnerId(conversation, userId), 'message:new', {
    conversationId: cid,
    message: toMessage(false),
    senderAlias: aliasForUser(userId)
  });

  return { message: toMessage(true) };
};

module.exports = { sendMessage, partnerId, findMine, MAX_MESSAGE_LENGTH };
