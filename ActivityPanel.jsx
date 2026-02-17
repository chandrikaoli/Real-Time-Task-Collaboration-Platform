import { useState, useEffect } from 'react';
import { activities as activitiesApi } from '../api';

const LABELS = {
  task_created: (a) => `${a.userName} created task "${a.payload?.title || '?'}"`,
  task_moved: (a) => `${a.userName} moved task from ${a.payload?.fromList} to ${a.payload?.toList}`,
  task_assigned: (a) => `${a.userName} assigned task to ${a.payload?.assigneeName}`,
  task_updated: (a) => `${a.userName} updated a task`,
  task_deleted: (a) => `${a.userName} deleted task "${a.payload?.title || '?'}"`,
};

export default function ActivityPanel({ boardId }) {
  const [data, setData] = useState({ activities: [], total: 0, page: 1, limit: 20 });

  const load = (page = 1) => {
    activitiesApi.list({ boardId, page, limit: 20 }).then((r) => setData(r.data));
  };

  useEffect(() => {
    if (!boardId) return;
    load();
  }, [boardId]);

  return (
    <div className="panel">
      <h4>Activity</h4>
      {data.activities.length === 0 ? (
        <p>No activity yet.</p>
      ) : (
        <>
          {data.activities.map((a) => (
            <div key={a._id} className="activity-item">
              {LABELS[a.type] ? LABELS[a.type](a) : a.type} — {new Date(a.createdAt).toLocaleString()}
            </div>
          ))}
          <div className="pagination">
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              disabled={data.page <= 1}
              onClick={() => load(data.page - 1)}
            >
              Prev
            </button>
            <span>Page {data.page}</span>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              disabled={data.page * data.limit >= data.total}
              onClick={() => load(data.page + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
