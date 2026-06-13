import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true, maxlength: 10000 },
  metadata: {
    topic: String,
    resources: [{ title: String, url: String }],
    concepts: [String]
  },
  feedback: { rating: { type: Number, min: 1, max: 5 }, helpful: Boolean },
  tokens: Number
}, { timestamps: true });

const conversationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, default: 'New Conversation', maxlength: 100 },
  subject: { type: String, trim: true, default: 'General' },
  messages: [messageSchema],
  summary: { type: String, maxlength: 500 },
  tags: [String],
  isArchived: { type: Boolean, default: false },
  totalTokensUsed: { type: Number, default: 0 },
  lastMessageAt: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model('Conversation', conversationSchema);