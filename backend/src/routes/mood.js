const express = require('express');
const { body } = require('express-validator');
const moodController = require('../controllers/moodController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { MOODS: validMoods } = require('../constants/moods');

const router = express.Router();

router.post(
  ['/mood-tracking', '/mood'],
  auth,
  [
    body('mood')
      .notEmpty()
      .withMessage('Mood is required')
      .isIn(validMoods)
      .withMessage(`Mood must be one of: ${validMoods.join(', ')}`),
    body('notes')
      .optional()
      .isLength({ max: 500 })
      .withMessage('Notes cannot exceed 500 characters')
  ],
  validate,
  moodController.recordMood
);

router.get(['/mood-history', '/moods'], auth, moodController.getMoodHistory);

module.exports = router;
