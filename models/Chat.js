const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  senderName: {
    type: String,
    required: true
  },
  senderType: {
    type: String,
    enum: ['end_user', 'employee', 'admin'],
    required: true
  },
  content: {
    type: String,
    required: true,
    trim: true
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'file'],
    default: 'text'
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

const chatSchema = new mongoose.Schema({
  roomId: {
    type: String,
    required: true,
    unique: true
  },
  endUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'paused', 'closed'],
    default: 'active'
  },
  topic: {
    type: String,
    enum: ['anxiety', 'depression', 'relationships', 'work', 'family', 'health', 'other'],
    required: true
  },
  stressLevel: {
    type: Number,
    min: 1,
    max: 10,
    default: 5
  },
  messages: [messageSchema],
  lastMessage: {
    type: Date,
    default: Date.now
  },
  endUserLastSeen: {
    type: Date,
    default: Date.now
  },
  employeeLastSeen: {
    type: Date,
    default: Date.now
  },
  isEndUserTyping: {
    type: Boolean,
    default: false
  },
  isEmployeeTyping: {
    type: Boolean,
    default: false
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    default: null
  },
  feedback: {
    type: String,
    maxlength: 500,
    default: null
  }
}, {
  timestamps: true
});

// Index for efficient queries
chatSchema.index({ endUserId: 1, employeeId: 1 });
chatSchema.index({ status: 1 });
chatSchema.index({ lastMessage: -1 });

// Method to add message
chatSchema.methods.addMessage = function(messageData) {
  this.messages.push(messageData);
  this.lastMessage = new Date();
  return this.save();
};

// Method to mark messages as read
chatSchema.methods.markAsRead = function(userId) {
  const now = new Date();
  this.messages.forEach(message => {
    if (message.senderId.toString() !== userId.toString() && !message.isRead) {
      message.isRead = true;
      message.readAt = now;
    }
  });
  
  if (this.endUserId.toString() === userId.toString()) {
    this.endUserLastSeen = now;
  } else if (this.employeeId.toString() === userId.toString()) {
    this.employeeLastSeen = now;
  }
  
  return this.save();
};

module.exports = mongoose.model('Chat', chatSchema); 