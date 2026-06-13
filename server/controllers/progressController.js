import Progress from '../models/Progress.js';
import User from '../models/User.js';
import Conversation from '../models/Conversation.js';
import Quiz from '../models/Quiz.js';

export const getProgress = async (req, res, next) => {
  try {
    const userId = req.user._id;

    let [progress, user] = await Promise.all([
      Progress.findOne({ userId }),
      User.findById(userId)
    ]);

    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!progress) progress = await Progress.create({ userId });

    const [conversationCount, quizCount] = await Promise.all([
      Conversation.countDocuments({ userId }),
      Quiz.countDocuments({ userId })
    ]);

    res.json({
      progress,
      user: {
        totalXP: user.totalXP,
        streak: user.streak,
        badges: user.badges,
        level: Math.floor(user.totalXP / 100) + 1
      },
      stats: {
        conversations: conversationCount,
        quizzes: quizCount
      }
    });
  } catch (err) { next(err); }
};

export const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [user, progress, recentConversations, recentQuizzes] = await Promise.all([
      User.findById(userId),
      Progress.findOne({ userId }),
      Conversation.find({ userId })
        .select('title subject lastMessageAt')
        .sort({ lastMessageAt: -1 })
        .limit(5),
      Quiz.find({ userId })
        .select('title subject bestScore timesPlayed createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
    ]);

    // Null checks
    if (!user) return res.status(404).json({ error: 'User not found' });
    const safeProgress = progress || await Progress.create({ userId });

    // Weekly activity
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const weeklyActivity = safeProgress.dailyActivity
      ?.filter(d => new Date(d.date) >= sevenDaysAgo)
      ?.map(d => ({
        date: d.date,
        xp: d.xpEarned,
        time: d.timeSpent,
        quizzes: d.quizzesCompleted
      })) || [];

    // Accuracy calculation
    const totalQ = safeProgress.totalQuestionsAnswered || 0;
    const totalC = safeProgress.totalCorrectAnswers || 0;
    const accuracy = totalQ > 0 ? Math.round((totalC / totalQ) * 100) : 0;

    res.json({
      user: {
        name: user.name,
        totalXP: user.totalXP,
        level: Math.floor(user.totalXP / 100) + 1,
        xpToNextLevel: 100 - (user.totalXP % 100),
        streak: user.streak,
        badges: user.badges,
        difficultyLevel: user.difficultyLevel,
        preferredSubjects: user.preferredSubjects
      },
      progress: {
        totalTimeSpent: safeProgress.totalTimeSpent || 0,
        totalQuestionsAnswered: totalQ,
        totalCorrectAnswers: totalC,
        totalQuizzesCompleted: safeProgress.totalQuizzesCompleted || 0,
        accuracy
      },
      recentActivity: {
        conversations: recentConversations,
        quizzes: recentQuizzes
      },
      weeklyActivity
    });
  } catch (err) { next(err); }
};

export const updateLearningTime = async (req, res, next) => {
  try {
    const { minutes } = req.body;
    const userId = req.user._id;

    // Input validation
    if (minutes === undefined || minutes === null)
      return res.status(400).json({ error: 'Minutes is required' });
    if (typeof minutes !== 'number' || isNaN(minutes))
      return res.status(400).json({ error: 'Minutes must be a number' });
    if (minutes <= 0 || minutes > 1440)
      return res.status(400).json({ error: 'Minutes must be between 1 and 1440' });

    let progress = await Progress.findOne({ userId });
    if (!progress) progress = await Progress.create({ userId });

    progress.totalTimeSpent += minutes;
    await progress.save();

    res.json({
      message: 'Time updated',
      totalTimeSpent: progress.totalTimeSpent
    });
  } catch (err) { next(err); }
};