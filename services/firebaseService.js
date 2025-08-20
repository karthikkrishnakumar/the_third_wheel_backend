const admin = require('firebase-admin');
const serviceAccount = require('../../firebase-service-account.json'); // You'll need to create this file

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: process.env.FIREBASE_DATABASE_URL
});

const db = admin.database();

class FirebaseService {
  constructor() {
    this.db = db;
  }

  // Send a message to a chat room
  async sendMessage(roomId, message) {
    try {
      const messageRef = this.db.ref(`chats/${roomId}/messages`).push();
      await messageRef.set({
        ...message,
        timestamp: admin.database.ServerValue.TIMESTAMP
      });
      return messageRef.key;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  // Update user typing status
  async updateTypingStatus(roomId, userId, isTyping, userType) {
    try {
      const typingRef = this.db.ref(`typingStatus/${roomId}/${userId}`);
      if (isTyping) {
        await typingRef.set({
          userId,
          userType,
          timestamp: admin.database.ServerValue.TIMESTAMP
        });
      } else {
        await typingRef.remove();
      }
    } catch (error) {
      console.error('Error updating typing status:', error);
      throw error;
    }
  }

  // Update user presence
  async updateUserPresence(userId, isOnline, lastSeen = null) {
    try {
      const userStatusRef = this.db.ref(`status/${userId}`);
      const status = isOnline 
        ? { status: 'online', lastSeen: null }
        : { status: 'offline', lastSeen: lastSeen || admin.database.ServerValue.TIMESTAMP };
      
      await userStatusRef.update(status);
    } catch (error) {
      console.error('Error updating user presence:', error);
      throw error;
    }
  }

  // Listen for new messages in a chat room
  listenForMessages(roomId, callback) {
    const messagesRef = this.db.ref(`chats/${roomId}/messages`);
    messagesRef.limitToLast(1).on('child_added', (snapshot) => {
      callback(snapshot.val());
    });
    
    // Return unsubscribe function
    return () => messagesRef.off('child_added');
  }

  // Listen for typing status changes in a chat room
  listenForTypingStatus(roomId, callback) {
    const typingRef = this.db.ref(`typingStatus/${roomId}`);
    
    typingRef.on('child_added', (snapshot) => {
      callback({ ...snapshot.val(), userId: snapshot.key, isTyping: true });
    });
    
    typingRef.on('child_removed', (snapshot) => {
      callback({ userId: snapshot.key, isTyping: false });
    });
    
    // Return unsubscribe function
    return () => {
      typingRef.off('child_added');
      typingRef.off('child_removed');
    };
  }
}

module.exports = new FirebaseService();
