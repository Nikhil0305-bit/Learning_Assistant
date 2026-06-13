import Groq from 'groq-sdk';
import Conversation from '../models/Conversation.js';
import Progress from '../models/Progress.js';
import User from '../models/User.js';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const SYSTEM_PROMPT = `You are LearnBot, an expert AI learning assistant. You are adaptive, engaging, structured, and encouraging. When explaining concepts: start simple, give examples, use analogies, include code examples in markdown code blocks when relevant, and suggest next steps. Format responses with proper markdown. End with a question to check understanding or a suggestion for what to study next. Keep responses under 600 words unless depth is needed.`;

export const sendMessage = async (req, res, next) => {
  try {
    const { message, conversationId, subject, difficulty } = req.body;
    const userId = req.user._id;

    if (!message || !message.trim())
      return res.status(400).json({ error: 'Message cannot be empty' });

    let conversation;
    if (conversationId) {
      conversation = await Conversation.findOne({ _id: conversationId, userId });
      if (!conversation) return res.status(404).json({ error: 'Conversation not found' });
    } else {
      conversation = new Conversation({
        userId,
        subject: subject || 'General',
        title: message.substring(0, 60) + (message.length > 60 ? '...' : ''),
        messages: []
      });
    }

    const recentMessages = conversation.messages
      .slice(-20)
      .map(m => ({ role: m.role, content: m.content }));
    recentMessages.push({ role: 'user', content: message });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const userContext = `Student level: ${difficulty || user.difficultyLevel}. Subject: ${subject || conversation.subject}.`;

    const response = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1500,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT + '\n\n' + userContext },
        ...recentMessages
      ]
    });

    const assistantMessage = response.choices[0].message.content;
    const tokensUsed = response.usage.prompt_tokens + response.usage.completion_tokens;

    conversation.messages.push({ role: 'user', content: message, metadata: { topic: subject } });
    conversation.messages.push({ role: 'assistant', content: assistantMessage, tokens: tokensUsed });
    conversation.lastMessageAt = new Date();
    conversation.totalTokensUsed += tokensUsed;
    await conversation.save();

    const progress = await Progress.findOne({ userId });
    if (progress) { progress.addXP(5); await progress.save(); }
    await User.findByIdAndUpdate(userId, { $inc: { totalXP: 5 } });

    res.json({
      conversationId: conversation._id,
      message: { role: 'assistant', content: assistantMessage, createdAt: new Date() },
      tokensUsed
    });
  } catch (err) {
    if (err.status === 429) return res.status(429).json({ error: 'AI rate limit reached' });
    next(err);
  }
};

export const getConversations = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const userId = req.user._id;

    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 20));

    const [conversations, total] = await Promise.all([
      Conversation.find({ userId, isArchived: false })
        .select('title subject lastMessageAt messages createdAt')
        .sort({ lastMessageAt: -1 })
        .limit(limitNum)
        .skip((pageNum - 1) * limitNum),
      Conversation.countDocuments({ userId })
    ]);

    const result = conversations.map(c => ({
      _id: c._id,
      title: c.title,
      subject: c.subject,
      lastMessageAt: c.lastMessageAt,
      createdAt: c.createdAt,
      messageCount: c.messages.length,
      lastMessage: c.messages.length > 0
        ? c.messages[c.messages.length - 1].content.substring(0, 120)
        : null
    }));

    res.json({
      conversations: result,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (err) { next(err); }
};

export const getConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      userId: req.user._id
    });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });
    res.json({ conversation });
  } catch (err) { next(err); }
};

export const deleteConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });
    res.json({ message: 'Conversation deleted' });
  } catch (err) { next(err); }
};

export const explainConcept = async (req, res, next) => {
  try {
    const { concept, subject, level } = req.body;

    if (!concept || !concept.trim())
      return res.status(400).json({ error: 'Concept is required' });

    const prompt = `Explain "${concept}" in ${subject || 'general terms'} for a ${level || req.user.difficultyLevel} level student. Include: definition, why it matters, concrete example, simple analogy, common misconceptions, and what to study next.`;

    const response = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1200,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt }
      ]
    });

    res.json({
      explanation: response.choices[0].message.content,
      concept,
      subject
    });
  } catch (err) { next(err); }
};