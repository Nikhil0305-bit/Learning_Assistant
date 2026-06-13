import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { authenticate } from '../middleware/auth.js';
const router = express.Router();
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SUBJECTS = [
  { id: 'mathematics', name: 'Mathematics', icon: '📐', color: '#6366f1', topics: ['Algebra', 'Calculus', 'Statistics', 'Geometry'] },
  { id: 'programming', name: 'Programming', icon: '💻', color: '#8b5cf6', topics: ['Python', 'JavaScript', 'Data Structures', 'Algorithms'] },
  { id: 'science', name: 'Science', icon: '🔬', color: '#06b6d4', topics: ['Physics', 'Chemistry', 'Biology', 'Astronomy'] },
  { id: 'history', name: 'History', icon: '📜', color: '#f59e0b', topics: ['World History', 'Ancient Civilizations', 'Modern History'] },
  { id: 'languages', name: 'Languages', icon: '🌍', color: '#10b981', topics: ['Grammar', 'Vocabulary', 'Literature', 'Writing'] },
  { id: 'economics', name: 'Economics', icon: '📊', color: '#ef4444', topics: ['Microeconomics', 'Macroeconomics', 'Finance'] },
  { id: 'philosophy', name: 'Philosophy', icon: '🤔', color: '#ec4899', topics: ['Ethics', 'Logic', 'Metaphysics'] },
  { id: 'arts', name: 'Arts & Design', icon: '🎨', color: '#f97316', topics: ['Design Principles', 'Art History', 'Color Theory'] }
];

router.get('/', authenticate, (req, res) => res.json({ subjects: SUBJECTS }));

router.post('/suggest', authenticate, async (req, res, next) => {
  try {
    const { subject, currentLevel, studiedTopics = [] } = req.body;
    const prompt = `Suggest the next 5 topics to study in ${subject} for a ${currentLevel || 'beginner'} student who studied: ${studiedTopics.join(', ') || 'nothing yet'}. Return ONLY a JSON array: [{ "topic": "Name", "description": "One sentence why", "difficulty": "beginner|intermediate|advanced", "estimatedHours": 2 }]`;
    const response = await anthropic.messages.create({ model: 'claude-sonnet-4-20250514', max_tokens: 600, messages: [{ role: 'user', content: prompt }] });
    const text = response.content[0].text;
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    res.json({ suggestions: jsonMatch ? JSON.parse(jsonMatch[0]) : [] });
  } catch (err) { next(err); }
});

export default router;