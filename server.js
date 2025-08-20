const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const admin = require('firebase-admin');
require('dotenv').config();

// Initialize Firebase Admin
const serviceAccount = require('../firebase-service-account.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: process.env.FIREBASE_DATABASE_URL
});

const connectDB = require('./config/database');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const chatRoutes = require('./routes/chats');
const adminRoutes = require('./routes/admin');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/admin', adminRoutes);

// Firebase Realtime Database reference
const db = admin.database();

// Middleware to update user presence
const updateUserPresence = (userId, isOnline) => {
  const userStatusRef = db.ref(`status/${userId}`);
  const status = isOnline 
    ? { status: 'online', lastSeen: null }
    : { status: 'offline', lastSeen: admin.database.ServerValue.TIMESTAMP };
  
  return userStatusRef.update(status);
};

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down server...');
  // Update all users as offline
  const updates = {};
  updates['serverStatus/lastShutdown'] = admin.database.ServerValue.TIMESTAMP;
  
  db.ref().update(updates).then(() => {
    console.log('Updated server status before shutdown');
    process.exit(0);
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Third Wheel Chat API is running',
    timestamp: new Date().toISOString()
  });
});

const PORT = process.env.PORT || 3000;

// Connect to database
connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
    console.log(`Firebase Realtime Database connected`);
  });
});

module.exports = { app }; 