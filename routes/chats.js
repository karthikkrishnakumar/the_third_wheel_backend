const express = require('express');
const Chat = require('../models/Chat');
const User = require('../models/User');
const { auth, requireEmployee, requireEndUser } = require('../middleware/auth');

const router = express.Router();

// Create new chat (end user only)
router.post('/create', auth, requireEndUser, async (req, res) => {
  try {
    const { employeeId, topic, stressLevel } = req.body;
    
    // Check if employee exists and is active
    const employee = await User.findOne({
      _id: employeeId,
      userType: 'employee',
      isActive: true
    });
    
    if (!employee) {
      return res.status(404).json({ error: 'Employee not found or inactive.' });
    }

    // Check if chat already exists
    const existingChat = await Chat.findOne({
      endUserId: req.user._id,
      employeeId: employeeId,
      status: { $in: ['active', 'paused'] }
    });

    if (existingChat) {
      return res.status(400).json({ error: 'Chat already exists with this employee.' });
    }

    // Create new chat
    const roomId = `chat_${req.user._id}_${employeeId}_${Date.now()}`;
    const chat = new Chat({
      roomId,
      endUserId: req.user._id,
      employeeId: employeeId,
      topic: topic || 'other',
      stressLevel: stressLevel || 5
    });

    await chat.save();

    res.status(201).json({
      message: 'Chat created successfully',
      chat: {
        id: chat._id,
        roomId: chat.roomId,
        employee: {
          id: employee._id,
          firstName: employee.firstName,
          lastName: employee.lastName,
          avatar: employee.avatar,
          department: employee.department
        },
        topic: chat.topic,
        stressLevel: chat.stressLevel,
        status: chat.status,
        createdAt: chat.createdAt
      }
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get user's chats
router.get('/my-chats', auth, async (req, res) => {
  try {
    let chats;
    
    if (req.user.userType === 'end_user') {
      chats = await Chat.find({ endUserId: req.user._id })
        .populate('employeeId', 'firstName lastName avatar department isOnline lastSeen')
        .sort({ lastMessage: -1 });
    } else if (req.user.userType === 'employee') {
      chats = await Chat.find({ employeeId: req.user._id })
        .populate('endUserId', 'firstName lastName avatar stressLevel preferredTopics isOnline lastSeen')
        .sort({ lastMessage: -1 });
    }

    res.json({ chats });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get specific chat
router.get('/:chatId', auth, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.chatId)
      .populate('endUserId', 'firstName lastName avatar stressLevel preferredTopics')
      .populate('employeeId', 'firstName lastName avatar department');

    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }

    // Check if user has access to this chat
    if (chat.endUserId._id.toString() !== req.user._id.toString() && 
        chat.employeeId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    res.json({ chat });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Add message to chat
router.post('/:chatId/messages', auth, async (req, res) => {
  try {
    const { content, messageType = 'text' } = req.body;
    
    const chat = await Chat.findById(req.params.chatId);
    
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }

    // Check if user has access to this chat
    if (chat.endUserId.toString() !== req.user._id.toString() && 
        chat.employeeId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    // Add message
    const messageData = {
      senderId: req.user._id,
      senderName: `${req.user.firstName} ${req.user.lastName}`,
      senderType: req.user.userType,
      content,
      messageType
    };

    await chat.addMessage(messageData);

    res.json({
      message: 'Message sent successfully',
      messageData: {
        ...messageData,
        id: chat.messages[chat.messages.length - 1]._id,
        timestamp: chat.messages[chat.messages.length - 1].createdAt
      }
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Mark messages as read
router.put('/:chatId/read', auth, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.chatId);
    
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }

    // Check if user has access to this chat
    if (chat.endUserId.toString() !== req.user._id.toString() && 
        chat.employeeId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    await chat.markAsRead(req.user._id);

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update chat status (employee only)
router.put('/:chatId/status', auth, requireEmployee, async (req, res) => {
  try {
    const { status } = req.body;
    
    const chat = await Chat.findById(req.params.chatId);
    
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }

    // Check if employee has access to this chat
    if (chat.employeeId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    chat.status = status;
    await chat.save();

    res.json({ message: 'Chat status updated', chat });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Rate chat (end user only)
router.post('/:chatId/rate', auth, requireEndUser, async (req, res) => {
  try {
    const { rating, feedback } = req.body;
    
    const chat = await Chat.findById(req.params.chatId);
    
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found.' });
    }

    // Check if end user has access to this chat
    if (chat.endUserId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    chat.rating = rating;
    chat.feedback = feedback;
    await chat.save();

    res.json({ message: 'Chat rated successfully', chat });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router; 