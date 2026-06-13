import Groq from 'groq-sdk';
import Quiz from '../models/Quiz.js';
import Progress from '../models/Progress.js';
import User from '../models/User.js';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];

export const generateQuiz = async (req, res, next) => {
  try {
    const { subject, topic, difficulty, questionCount = 5 } = req.body;

    // Validation
    if (!subject || !topic)
      return res.status(400).json({ error: 'Subject and topic are required' });
    if (subject.trim().length < 2 || topic.trim().length < 2)
      return res.status(400).json({ error: 'Subject and topic must be at least 2 characters' });
    const count = parseInt(questionCount);
    if (isNaN(count) || count < 1 || count > 20)
      return res.status(400).json({ error: 'Question count must be between 1 and 20' });
    const diff = difficulty && VALID_DIFFICULTIES.includes(difficulty) ? difficulty : 'medium';

    const prompt = `Generate a ${diff} difficulty quiz about "${topic}" in ${subject}. Create exactly ${count} multiple-choice questions. Return ONLY valid JSON with no extra text:
{
  "title": "Quiz title",
  "questions": [
    {
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "Option A",
      "explanation": "Why this is correct",
      "difficulty": "${diff}",
      "type": "multiple-choice",
      "points": 10
    }
  ]
}
Rules: exactly 4 options per question, correctAnswer must exactly match one option, explanations 1-2 sentences.`;

    const response = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 2000,
      messages: [
        {
          role: 'system',
          content: 'You are a quiz generator. Always respond with valid JSON only. No markdown, no explanation, just the JSON object.'
        },
        { role: 'user', content: prompt }
      ]
    });

    let quizData;
    try {
      const text = response.choices[0].message.content;
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON found');
      quizData = JSON.parse(jsonMatch[0]);
    } catch {
      return res.status(500).json({ error: 'Failed to parse AI response. Please try again.' });
    }

    // Validate parsed quiz structure
    if (!quizData.questions || !Array.isArray(quizData.questions) || quizData.questions.length === 0)
      return res.status(500).json({ error: 'AI returned invalid quiz structure. Please try again.' });

    const quiz = await Quiz.create({
      userId: req.user._id,
      title: quizData.title || `${topic} Quiz`,
      subject: subject.trim(),
      topic: topic.trim(),
      difficulty: diff,
      questions: quizData.questions,
      aiGenerated: true
    });

    res.status(201).json({ message: 'Quiz generated successfully', quiz });
  } catch (err) {
    if (err.status === 429) return res.status(429).json({ error: 'AI rate limit reached. Please wait a moment.' });
    next(err);
  }
};

export const getQuizzes = async (req, res, next) => {
  try {
    const { page = 1, limit = 12, subject } = req.query;

    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 12));

    const query = { userId: req.user._id };
    if (subject) query.subject = subject;

    const [quizzes, total] = await Promise.all([
      Quiz.find(query)
        .select('-questions.correctAnswer -questions.explanation -attempts')
        .sort({ createdAt: -1 })
        .limit(limitNum)
        .skip((pageNum - 1) * limitNum),
      Quiz.countDocuments(query)
    ]);

    res.json({
      quizzes,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (err) { next(err); }
};

export const getQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOne({
      _id: req.params.id,
      $or: [{ userId: req.user._id }, { isPublic: true }]
    });
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    // Strip answers before sending to client
    const quizForClient = {
      ...quiz.toObject(),
      questions: quiz.questions.map(q => ({
        _id: q._id,
        question: q.question,
        options: q.options,
        type: q.type,
        difficulty: q.difficulty,
        points: q.points
      }))
    };

    res.json({ quiz: quizForClient });
  } catch (err) { next(err); }
};

export const submitQuiz = async (req, res, next) => {
  try {
    const { answers, timeTaken } = req.body;
    const userId = req.user._id;

    // Validation
    if (!answers || !Array.isArray(answers))
      return res.status(400).json({ error: 'Answers must be an array' });

    const quiz = await Quiz.findOne({
      _id: req.params.id,
      $or: [{ userId }, { isPublic: true }]
    });
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });

    if (answers.length !== quiz.questions.length)
      return res.status(400).json({ error: `Expected ${quiz.questions.length} answers, got ${answers.length}` });

    // Grade answers
    let totalScore = 0;
    let maxScore = 0;
    const gradedAnswers = quiz.questions.map((q, i) => {
      const isCorrect = answers[i] === q.correctAnswer;
      totalScore += isCorrect ? q.points : 0;
      maxScore += q.points;
      return {
        questionIndex: i,
        answer: answers[i] || null,
        isCorrect,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation
      };
    });

    const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
    const xpEarned = Math.floor(percentage / 10) * 5;
    const grade = percentage >= 90 ? 'A' : percentage >= 80 ? 'B' : percentage >= 70 ? 'C' : percentage >= 60 ? 'D' : 'F';

    // Update quiz stats
    quiz.attempts.push({
      userId,
      answers: gradedAnswers,
      score: totalScore,
      percentage,
      timeTaken: timeTaken || 0
    });
    quiz.timesPlayed += 1;
    if (percentage > quiz.bestScore) quiz.bestScore = percentage;
    quiz.averageScore = Math.round(
      quiz.attempts.reduce((s, a) => s + a.percentage, 0) / quiz.attempts.length
    );
    await quiz.save();

    // Update user XP and progress in parallel
    const [, progress] = await Promise.all([
      User.findByIdAndUpdate(userId, { $inc: { totalXP: xpEarned } }),
      Progress.findOne({ userId })
    ]);

    if (progress) {
      progress.addXP(xpEarned);
      progress.totalQuestionsAnswered += quiz.questions.length;
      progress.totalCorrectAnswers += gradedAnswers.filter(a => a.isCorrect).length;
      progress.totalQuizzesCompleted += 1;
      await progress.save();
    }

    res.json({
      score: totalScore,
      maxScore,
      percentage,
      xpEarned,
      gradedAnswers,
      timeTaken: timeTaken || 0,
      passed: percentage >= 60,
      grade
    });
  } catch (err) { next(err); }
};

export const deleteQuiz = async (req, res, next) => {
  try {
    const quiz = await Quiz.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });
    if (!quiz) return res.status(404).json({ error: 'Quiz not found' });
    res.json({ message: 'Quiz deleted' });
  } catch (err) { next(err); }
};