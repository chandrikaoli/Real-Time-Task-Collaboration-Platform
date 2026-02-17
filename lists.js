import express from 'express';
import List from '../models/List.js';
import Board from '../models/Board.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();
router.use(authMiddleware);

router.post('/', async (req, res) => {
  try {
    const { title, boardId } = req.body;
    if (!title || !boardId) return res.status(400).json({ error: 'Title and boardId required' });
    const board = await Board.findOne({ _id: boardId, ownerId: req.user._id });
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const count = await List.countDocuments({ boardId });
    const list = await List.create({ title, boardId, order: count });
    res.status(201).json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { title } = req.body;
    const list = await List.findById(req.params.id);
    if (!list) return res.status(404).json({ error: 'List not found' });
    const board = await Board.findOne({ _id: list.boardId, ownerId: req.user._id });
    if (!board) return res.status(404).json({ error: 'Board not found' });
    if (title) list.title = title;
    await list.save();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
