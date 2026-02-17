import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema({
  type: { type: String, required: true, enum: ['task_created', 'task_moved', 'task_assigned', 'task_updated', 'task_deleted'] },
  boardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Board', required: true },
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: String,
  payload: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

export default mongoose.model('Activity', activitySchema);
