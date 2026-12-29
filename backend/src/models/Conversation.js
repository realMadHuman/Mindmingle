const mongoose = require('mongoose');

// One conversation per pair of users. `pairKey` (sorted ids joined) makes the pair unique.
const conversationSchema = new mongoose.Schema({
  participants: {
    type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    validate: [(v) => v.length === 2, 'A conversation needs exactly two participants'],
    index: true
  },
  pairKey: { type: String, required: true, unique: true },
  lastMessage: { type: String, default: '' },
  // Null until the first message, so empty conversations stay out of the inbox.
  lastMessageAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Conversation', conversationSchema);
