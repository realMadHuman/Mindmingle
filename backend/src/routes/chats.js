const express = require('express');
const { body } = require('express-validator');
const chatController = require('../controllers/chatController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.post(
  '/chats',
  auth,
  [body('postId').isMongoId().withMessage('A valid postId is required')],
  validate,
  chatController.startChat
);

router.get('/chats', auth, chatController.getConversations);
// Declared before the /:id routes so "unread-count" is not parsed as an id.
router.get('/chats/unread-count', auth, chatController.getUnreadCount);
router.get('/chats/:id/messages', auth, validateObjectId(), chatController.getMessages);
router.post(
  '/chats/:id/messages',
  auth,
  validateObjectId(),
  [body('body').trim().notEmpty().withMessage('Message is required').isLength({ max: 1000 }).withMessage('Message cannot exceed 1000 characters')],
  validate,
  chatController.sendMessage
);

module.exports = router;
