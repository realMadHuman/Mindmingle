const mongoose = require('mongoose');
const { MOODS } = require('../constants/moods');

const CATEGORIES = ['General', 'Anxiety', 'Self-Care', 'Motivation'];

const postSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'User ID is required'] },
  alias: { type: String, required: [true, 'Alias is required'] },
  body: { type: String, required: [true, 'Post body is required'], trim: true, maxlength: [500, 'Post cannot exceed 500 characters'] },
  category: { type: String, enum: { values: CATEGORIES, message: '{VALUE} is not a valid category' }, default: 'General' },
  // Optional in the schema so posts created before moods existed stay valid; the route requires it for new posts.
  mood: { type: String, enum: { values: MOODS, message: '{VALUE} is not a valid mood' }, index: true },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now, index: true }
});

const Post = mongoose.model('Post', postSchema);
Post.CATEGORIES = CATEGORIES;

module.exports = Post;
