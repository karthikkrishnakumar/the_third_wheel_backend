const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid token.' });
    }

    if (!user.isActive) {
      return res.status(401).json({ error: 'Account is deactivated.' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token.' });
  }
};

const requireAdmin = async (req, res, next) => {
  if (req.user.userType !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Admin privileges required.' });
  }
  next();
};

const requireEmployee = async (req, res, next) => {
  if (req.user.userType !== 'employee' && req.user.userType !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Employee privileges required.' });
  }
  next();
};

const requireEndUser = async (req, res, next) => {
  if (req.user.userType !== 'end_user') {
    return res.status(403).json({ error: 'Access denied. End user privileges required.' });
  }
  next();
};

module.exports = { auth, requireAdmin, requireEmployee, requireEndUser }; 