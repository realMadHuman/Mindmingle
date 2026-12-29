const mongoose = require('mongoose');
const { MOODS } = require('../constants/moods');

const moodEntrySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  mood: {
    type: String,
    required: [true, 'Mood is required'],
    enum: {
      values: MOODS,
      message: '{VALUE} is not a valid mood'
    }
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters'],
    default: ''
  },
  date: {
    type: Date,
    default: Date.now
  }
});

const MoodEntry = mongoose.model('MoodEntry', moodEntrySchema);

module.exports = MoodEntry;
