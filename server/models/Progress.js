import mongoose from 'mongoose';

const dailyActivitySchema = new mongoose.Schema({
  date: { type: Date, required: true },
  xpEarned: { type: Number, default: 0 },
  timeSpent: { type: Number, default: 0 },
  messagesExchanged: { type: Number, default: 0 },
  quizzesCompleted: { type: Number, default: 0 },
  topicsStudied: [String]
});

const progressSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  subjects: [{
    name: { type: String, required: true },
    totalTimeSpent: { type: Number, default: 0 },
    overallMastery: { type: Number, default: 0, min: 0, max: 100 },
    startedAt: { type: Date, default: Date.now },
    lastStudied: Date
  }],
  dailyActivity: [dailyActivitySchema],
  totalTimeSpent: { type: Number, default: 0 },
  totalXPEarned: { type: Number, default: 0 },
  totalQuestionsAnswered: { type: Number, default: 0 },
  totalCorrectAnswers: { type: Number, default: 0 },
  totalQuizzesCompleted: { type: Number, default: 0 },
  totalConversations: { type: Number, default: 0 },
  weeklyGoal: { target: { type: Number, default: 300 }, current: { type: Number, default: 0 } }
}, { timestamps: true });

progressSchema.methods.addXP = function (amount) {
  this.totalXPEarned += amount;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let day = this.dailyActivity.find(d => {
    const a = new Date(d.date); a.setHours(0,0,0,0);
    return a.getTime() === today.getTime();
  });
  if (!day) this.dailyActivity.push({ date: today, xpEarned: amount });
  else day.xpEarned += amount;
  if (this.dailyActivity.length > 90) this.dailyActivity = this.dailyActivity.slice(-90);
};

export default mongoose.model('Progress', progressSchema);