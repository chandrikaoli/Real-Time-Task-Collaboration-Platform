import express from 'express';
import Task from '../models/Task.js';
import List from '../models/List.js';
import Board from '../models/Board.js';
import User from '../models/User.js';
import { authMiddleware } from '../middleware/auth.js';
import { logActivity } from '../services/activity.js';

const router = express.Router();
router.use(authMiddleware);

function getIo(req) {
  return req.app.get('io');
}

router.get('/', async (req, res) => {
  try {
    const { boardId, listId, search, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (boardId) filter.boardId = boardId;
    if (listId) filter.listId = listId;
    if (search) filter.title = { $regex: search, $options: 'i' };

    const board = boardId ? await Board.findOne({ _id: boardId, ownerId: req.user._id }) : null;
    if (boardId && !board) return res.status(404).json({ error: 'Board not found' });

    const skip = (Number(page) - 1) * Number(limit);
    const [tasks, total] = await Promise.all([
      Task.find(filter).populate('assignedTo', 'name email').sort({ order: 1 }).skip(skip).limit(Number(limit)),
      Task.countDocuments(filter),
    ]);
    res.json({ tasks, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, listId, boardId } = req.body;
    if (!title || !listId || !boardId) return res.status(400).json({ error: 'Title, listId and boardId required' });
    const board = await Board.findOne({ _id: boardId, ownerId: req.user._id });
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const list = await List.findOne({ _id: listId, boardId });
    if (!list) return res.status(404).json({ error: 'List not found' });

    const count = await Task.countDocuments({ listId });
    const task = await Task.create({ title, listId, boardId, order: count });
    await task.populate('assignedTo', 'name email');

    await logActivity('task_created', {
      boardId,
      taskId: task._id,
      userId: req.user._id,
      userName: req.user.name,
      payload: { title: task.title },
    });

    const io = getIo(req);
    if (io) io.to(`board-${boardId}`).emit('task:created', { task });

    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    const board = await Board.findOne({ _id: task.boardId, ownerId: req.user._id });
    if (!board) return res.status(404).json({ error: 'Board not found' });

    const { title, listId, assignedTo } = req.body;
    if (title !== undefined) task.title = title;
    if (assignedTo !== undefined) {
      const prev = task.assignedTo?.toString();
      task.assignedTo = assignedTo || null;
      if (prev !== (task.assignedTo?.toString() || '')) {
        const assignee = assignedTo ? await User.findById(assignedTo).select('name') : null;
        await logActivity('task_assigned', {
          boardId: task.boardId,
          taskId: task._id,
          userId: req.user._id,
          userName: req.user.name,
          payload: { assigneeName: assignee?.name || 'Unassigned' },
        });
      }
    }
    if (listId !== undefined && listId !== task.listId.toString()) {
      const fromList = await List.findById(task.listId);
      const toList = await List.findOne({ _id: listId, boardId: task.boardId });
      if (!toList) return res.status(400).json({ error: 'Invalid list' });
      await logActivity('task_moved', {
        boardId: task.boardId,
        taskId: task._id,
        userId: req.user._id,
        userName: req.user.name,
        payload: { fromList: fromList?.title, toList: toList.title },
      });
      task.listId = listId;
    }

    await task.save();
    await task.populate('assignedTo', 'name email');

    const io = getIo(req);
    if (io) io.to(`board-${task.boardId}`).emit('task:updated', { task });

    res.json(task);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    const board = await Board.findOne({ _id: task.boardId, ownerId: req.user._id });
    if (!board) return res.status(404).json({ error: 'Board not found' });

    const boardId = task.boardId;
    await logActivity('task_deleted', {
      boardId,
      taskId: task._id,
      userId: req.user._id,
      userName: req.user.name,
      payload: { title: task.title },
    });
    await task.deleteOne();

    const io = getIo(req);
    if (io) io.to(`board-${boardId}`).emit('task:deleted', { taskId: req.params.id });

    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
