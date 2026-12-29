const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Post = require('../models/Post');
const { aliasForUser } = require('../utils/alias');
const chatService = require('../services/chatService');
const { emitToUser } = require('../realtime/emitter');

const MAX_CONVERSATIONS = 50;
const MAX_MESSAGES = 200;

const pairKey = (a, b) => [String(a), String(b)].sort().join('_');
const { partnerId, findMine } = chatService;

// Starts (or reopens) a chat with the author of a post. Only aliases are ever returned.
const startChat = async (req, res, next) => {
  try {
    const post = await Post.findById(req.body.postId);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.userId.toString() === String(req.userId)) {
      return res.status(400).json({ error: 'You cannot chat with yourself' });
    }

    const key = pairKey(req.userId, post.userId);
    const upsert = () =>
      Conversation.findOneAndUpdate(
        { pairKey: key },
        { $setOnInsert: { pairKey: key, participants: [req.userId, post.userId] } },
        { upsert: true, new: true }
      );

    let conversation;
    try {
      conversation = await upsert();
    } catch (err) {
      // Two simultaneous first requests: the loser hits the unique index, so just read the winner's row.
      if (err.code !== 11000) throw err;
      conversation = await Conversation.findOne({ pairKey: key });
    }

    return res.status(200).json({
      conversation: { id: conversation._id.toString(), partnerAlias: aliasForUser(post.userId) }
    });
  } catch (error) {
    next(error);
  }
};

const getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ participants: req.userId, lastMessageAt: { $ne: null } })
      .sort({ lastMessageAt: -1 })
      .limit(MAX_CONVERSATIONS);

    const unread = await Message.aggregate([
      {
        $match: {
          conversationId: { $in: conversations.map((c) => c._id) },
          senderId: { $ne: new mongoose.Types.ObjectId(req.userId) },
          readAt: null
        }
      },
      { $group: { _id: '$conversationId', count: { $sum: 1 } } }
    ]);
    const unreadById = Object.fromEntries(unread.map((u) => [u._id.toString(), u.count]));

    return res.status(200).json({
      conversations: conversations.map((c) => ({
        id: c._id.toString(),
        partnerAlias: aliasForUser(partnerId(c, req.userId)),
        lastMessage: c.lastMessage,
        lastMessageAt: c.lastMessageAt.toISOString(),
        unreadCount: unreadById[c._id.toString()] || 0
      }))
    });
  } catch (error) {
    next(error);
  }
};

const getUnreadCount = async (req, res, next) => {
  try {
    const ids = await Conversation.find({ participants: req.userId }).distinct('_id');
    const unreadCount = await Message.countDocuments({
      conversationId: { $in: ids },
      senderId: { $ne: req.userId },
      readAt: null
    });
    return res.status(200).json({ unreadCount });
  } catch (error) {
    next(error);
  }
};

// Returns the thread and marks the partner's messages as read.
const getMessages = async (req, res, next) => {
  try {
    const conversation = await findMine(req.params.id, req.userId);
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

    const read = await Message.updateMany(
      { conversationId: conversation._id, senderId: { $ne: req.userId }, readAt: null },
      { $set: { readAt: new Date() } }
    );
    // Lets the reader's other tabs refresh their unread badge.
    if (read.modifiedCount) emitToUser(req.userId, 'chat:read', { conversationId: conversation._id.toString() });

    const messages = await Message.find({ conversationId: conversation._id }).sort({ createdAt: -1 }).limit(MAX_MESSAGES);

    return res.status(200).json({
      partnerAlias: aliasForUser(partnerId(conversation, req.userId)),
      messages: messages.reverse().map((m) => ({
        id: m._id.toString(),
        body: m.body,
        mine: m.senderId.toString() === String(req.userId),
        createdAt: m.createdAt.toISOString()
      }))
    });
  } catch (error) {
    next(error);
  }
};

const sendMessage = async (req, res, next) => {
  try {
    const result = await chatService.sendMessage({ userId: req.userId, conversationId: req.params.id, body: req.body.body });
    if (result.error) return res.status(result.error.status).json({ error: result.error.message });
    return res.status(201).json({ message: result.message });
  } catch (error) {
    next(error);
  }
};

module.exports = { startChat, getConversations, getUnreadCount, getMessages, sendMessage };
