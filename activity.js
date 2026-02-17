import Activity from '../models/Activity.js';

export async function logActivity(type, { boardId, taskId, userId, userName, payload }) {
  return Activity.create({ type, boardId, taskId, userId, userName, payload });
}
