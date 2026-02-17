import express from 'express';
import Activity from '../models/Activity.js';
import Board from '../models/Board.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const { boardId, page = 1, limit = 20 } = req.query;
    if (!boardId) return res.status(400).json({ error: 'boardId required' });
    const board = await Board.findOne({ _id: boardId, ownerId: req.user._id });
    if (!board) return res.status(404).json({ error: 'Board not found' });

    const skip = (Number(page) - 1) * Number(limit);
    const [activities, total] = await Promise.all([
      Activity.find({ boardId }).populate('taskId', 'title').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Activity.countDocuments({ boardId }),
    ]);
    res.json({ activities, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
