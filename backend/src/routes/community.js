const express = require('express');
const { body } = require('express-validator');
const communityController = require('../controllers/communityController');
const Post = require('../models/Post');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const validateObjectId = require('../middleware/validateObjectId');
const { MOODS } = require('../constants/moods');

const router = express.Router();

router.get('/community/posts', auth, communityController.getPosts);

router.get('/community/people', auth, communityController.getPeople);

router.post(
  '/community/posts',
  auth,
  [
    body('body').trim().notEmpty().withMessage('Post body is required').isLength({ max: 500 }).withMessage('Post cannot exceed 500 characters'),
    body('mood').notEmpty().withMessage('Mood is required').isIn(MOODS).withMessage(`Mood must be one of: ${MOODS.join(', ')}`),
    body('category').optional().isIn(Post.CATEGORIES).withMessage(`Category must be one of: ${Post.CATEGORIES.join(', ')}`)
  ],
  validate,
  communityController.createPost
);

router.post('/community/posts/:id/like', auth, validateObjectId(), communityController.toggleLike);

module.exports = router;
