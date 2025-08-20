const express = require('express');
const User = require('../models/User');
const Chat = require('../models/Chat');
const { auth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Get dashboard statistics
router.get('/dashboard', auth, requireAdmin, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ userType: 'end_user' });
    const totalEmployees = await User.countDocuments({ userType: 'employee' });
    const activeChats = await Chat.countDocuments({ status: 'active' });
    const totalChats = await Chat.countDocuments();
    
    // Get recent chats
    const recentChats = await Chat.find()
      .populate('endUserId', 'firstName lastName')
      .populate('employeeId', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(10);

    // Get online users
    const onlineUsers = await User.countDocuments({ isOnline: true });
    const onlineEmployees = await User.countDocuments({ 
      userType: 'employee', 
      isOnline: true 
    });

    res.json({
      statistics: {
        totalUsers,
        totalEmployees,
        activeChats,
        totalChats,
        onlineUsers,
        onlineEmployees
      },
      recentChats
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all chats (admin only)
router.get('/chats', auth, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, search } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { 'endUserId.firstName': { $regex: search, $options: 'i' } },
        { 'endUserId.lastName': { $regex: search, $options: 'i' } },
        { 'employeeId.firstName': { $regex: search, $options: 'i' } },
        { 'employeeId.lastName': { $regex: search, $options: 'i' } }
      ];
    }

    const chats = await Chat.find(query)
      .populate('endUserId', 'firstName lastName email')
      .populate('employeeId', 'firstName lastName email department')
      .sort({ lastMessage: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Chat.countDocuments(query);

    res.json({
      chats,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get chat statistics
router.get('/chat-stats', auth, requireAdmin, async (req, res) => {
  try {
    const totalChats = await Chat.countDocuments();
    const activeChats = await Chat.countDocuments({ status: 'active' });
    const pausedChats = await Chat.countDocuments({ status: 'paused' });
    const closedChats = await Chat.countDocuments({ status: 'closed' });

    // Average rating
    const ratedChats = await Chat.find({ rating: { $exists: true, $ne: null } });
    const averageRating = ratedChats.length > 0 
      ? ratedChats.reduce((sum, chat) => sum + chat.rating, 0) / ratedChats.length 
      : 0;

    // Topic distribution
    const topicStats = await Chat.aggregate([
      { $group: { _id: '$topic', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      totalChats,
      activeChats,
      pausedChats,
      closedChats,
      averageRating: Math.round(averageRating * 100) / 100,
      topicStats
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get employee performance
router.get('/employee-performance', auth, requireAdmin, async (req, res) => {
  try {
    const employees = await User.find({ userType: 'employee' });
    const performance = [];

    for (const employee of employees) {
      const chats = await Chat.find({ employeeId: employee._id });
      const activeChats = chats.filter(chat => chat.status === 'active').length;
      const totalChats = chats.length;
      const ratedChats = chats.filter(chat => chat.rating);
      const averageRating = ratedChats.length > 0 
        ? ratedChats.reduce((sum, chat) => sum + chat.rating, 0) / ratedChats.length 
        : 0;

      performance.push({
        employee: {
          id: employee._id,
          firstName: employee.firstName,
          lastName: employee.lastName,
          department: employee.department,
          isOnline: employee.isOnline
        },
        stats: {
          totalChats,
          activeChats,
          averageRating: Math.round(averageRating * 100) / 100
        }
      });
    }

    res.json({ performance });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Create employee (admin only)
router.post('/create-employee', auth, requireAdmin, async (req, res) => {
  try {
    const { username, email, password, firstName, lastName, department } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists with this email or username.' });
    }

    // Create new employee
    const employee = new User({
      username,
      email,
      password,
      firstName,
      lastName,
      userType: 'employee',
      department
    });

    await employee.save();

    res.status(201).json({
      message: 'Employee created successfully',
      employee: employee.toPublicJSON()
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update employee (admin only)
router.put('/employees/:employeeId', auth, requireAdmin, async (req, res) => {
  try {
    const { firstName, lastName, department, isActive } = req.body;
    
    const updates = {};
    if (firstName) updates.firstName = firstName;
    if (lastName) updates.lastName = lastName;
    if (department) updates.department = department;
    if (isActive !== undefined) updates.isActive = isActive;

    const employee = await User.findByIdAndUpdate(
      req.params.employeeId,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    if (!employee) {
      return res.status(404).json({ error: 'Employee not found.' });
    }

    res.json({ employee: employee.toPublicJSON() });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router; 