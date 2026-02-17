import express from 'express';
import Board from '../models/Board.js';
import List from '../models/List.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const boards = await Board.find({ ownerId: req.user._id }).sort({ createdAt: -1 });
    res.json(boards);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) return res.status(400).json({ error: 'Title required' });
    const board = await Board.create({ title, ownerId: req.user._id });
    await List.insertMany([
      { title: 'Todo', boardId: board._id, order: 0 },
      { title: 'Doing', boardId: board._id, order: 1 },
      { title: 'Done', boardId: board._id, order: 2 },
    ]);
    res.status(201).json(board);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const board = await Board.findOne({ _id: req.params.id, ownerId: req.user._id });
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const lists = await List.find({ boardId: board._id }).sort({ order: 1 });
    res.json({ board, lists });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
