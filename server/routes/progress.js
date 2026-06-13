import express from 'express';
import { getProgress, getDashboardStats, updateLearningTime } from '../controllers/progressController.js';
import { authenticate } from '../middleware/auth.js';
const router = express.Router();
router.use(authenticate);
router.get('/', getProgress);
router.get('/dashboard', getDashboardStats);
router.post('/time', updateLearningTime);
export default router;