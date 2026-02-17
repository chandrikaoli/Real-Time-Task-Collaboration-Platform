import { useState } from 'react';
import { tasks as tasksApi } from '../api';

export default function TaskModal({ task, users, onClose, onUpdated }) {
  const [title, setTitle] = useState(task.title);
  const [assignedTo, setAssignedTo] = useState(task.assignedTo?._id || '');

  const save = () => {
    tasksApi.update(task._id, { title, assignedTo: assignedTo || null }).then(onUpdated);
  };

  const remove = () => {
    if (window.confirm('Delete this task?')) {
      tasksApi.delete(task._id).then(onUpdated);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Edit task</h3>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          style={{ width: '100%', marginBottom: '0.5rem' }}
        />
        <label>Assign to</label>
        <select
          value={assignedTo}
          onChange={(e) => setAssignedTo(e.target.value)}
        >
          <option value="">Unassigned</option>
          {users.map((u) => (
            <option key={u._id} value={u._id}>{u.name}</option>
          ))}
        </select>
        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="btn" onClick={save}>Save</button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-secondary" onClick={remove} style={{ marginLeft: 'auto', color: '#b91c1c' }}>
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
