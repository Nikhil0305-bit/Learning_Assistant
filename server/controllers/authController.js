import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Progress from '../models/Progress.js';

const generateToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

const validateEmail = (email) => /^\S+@\S+\.\S+$/.test(email);

export const register = async (req, res, next) => {
  try {
    const { name, email, password, difficultyLevel, preferredSubjects } = req.body;

    // Input validation
    if (!name || !email || !password)
      return res.status(400).json({ error: 'Name, email and password are required' });
    if (name.trim().length < 2)
      return res.status(400).json({ error: 'Name must be at least 2 characters' });
    if (!validateEmail(email))
      return res.status(400).json({ error: 'Invalid email format' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase(),
      password,
      difficultyLevel: difficultyLevel || 'beginner',
      preferredSubjects: preferredSubjects || []
    });

    await Progress.create({ userId: user._id });

    const token = generateToken(user._id);
    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: user.toSafeObject()
    });
  } catch (err) { next(err); }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Input validation
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required' });
    if (!validateEmail(email))
      return res.status(400).json({ error: 'Invalid email format' });

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid email or password' });

    if (!user.isActive) return res.status(403).json({ error: 'Account deactivated' });

    user.updateStreak();
    await user.save();

    const token = generateToken(user._id);
    res.json({
      message: 'Login successful',
      token,
      user: user.toSafeObject()
    });
  } catch (err) { next(err); }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({ user: user.toSafeObject() });
  } catch (err) { next(err); }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, learningGoals, preferredSubjects, difficultyLevel } = req.body;

    // Input validation
    if (name && name.trim().length < 2)
      return res.status(400).json({ error: 'Name must be at least 2 characters' });
    if (difficultyLevel && !['beginner', 'intermediate', 'advanced'].includes(difficultyLevel))
      return res.status(400).json({ error: 'Invalid difficulty level' });

    const updates = {};
    if (name) updates.name = name.trim();
    if (learningGoals) updates.learningGoals = learningGoals;
    if (preferredSubjects) updates.preferredSubjects = preferredSubjects;
    if (difficultyLevel) updates.difficultyLevel = difficultyLevel;

    if (Object.keys(updates).length === 0)
      return res.status(400).json({ error: 'No valid fields to update' });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({ message: 'Profile updated', user: user.toSafeObject() });
  } catch (err) { next(err); }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Input validation
    if (!currentPassword || !newPassword)
      return res.status(400).json({ error: 'Both current and new password are required' });
    if (newPassword.length < 6)
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    if (currentPassword === newPassword)
      return res.status(400).json({ error: 'New password must be different from current password' });

    const user = await User.findById(req.user._id).select('+password');
    if (!user) return res.status(404).json({ error: 'User not found' });

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return res.status(400).json({ error: 'Current password is incorrect' });

    user.password = newPassword;
    await user.save();

    const token = generateToken(user._id);
    res.json({ message: 'Password changed successfully', token });
  } catch (err) { next(err); }
};

export const deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password)
      return res.status(400).json({ error: 'Password is required to delete account' });

    const user = await User.findById(req.user._id).select('+password');
    if (!user) return res.status(404).json({ error: 'User not found' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(400).json({ error: 'Incorrect password' });

    await User.findByIdAndDelete(req.user._id);
    await Progress.findOneAndDelete({ userId: req.user._id });

    res.json({ message: 'Account deleted successfully' });
  } catch (err) { next(err); }
};