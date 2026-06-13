import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: [{ type: String }],
  correctAnswer: { type: String, required: true },
  explanation: String,
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  type: { type: String, enum: ['multiple-choice', 'true-false', 'short-answer'], default: 'multiple-choice' },
  points: { type: Number, default: 10 }
});

const attemptSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  answers: [{ questionIndex: Number, answer: String, isCorrect: Boolean, timeTaken: Number }],
  score: Number, percentage: Number, timeTaken: Number,
  completedAt: { type: Date, default: Date.now }
});

const quizSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, maxlength: 150 },
  subject: { type: String, required: true },
  topic: { type: String },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard', 'mixed'], default: 'medium' },
  questions: [questionSchema],
  attempts: [attemptSchema],
  bestScore: { type: Number, default: 0 },
  averageScore: { type: Number, default: 0 },
  timesPlayed: { type: Number, default: 0 },
  isPublic: { type: Boolean, default: false },
  tags: [String],
  aiGenerated: { type: Boolean, default: true },
  generationPrompt: String
}, { timestamps: true });

export default mongoose.model('Quiz', quizSchema);