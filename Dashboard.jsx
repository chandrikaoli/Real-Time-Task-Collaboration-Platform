import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { boards as boardsApi } from '../api';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [boards, setBoards] = useState([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => boardsApi.list().then((r) => setBoards(r.data)).finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const createBoard = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await boardsApi.create({ title: title.trim() });
      setTitle('');
      load();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed');
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h2>Task Collaboration</h2>
        <div>
          <span style={{ marginRight: '1rem' }}>{user?.name}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>
            Logout
          </button>
        </div>
      </header>
      <h3>Boards</h3>
      <form onSubmit={createBoard} className="form-inline" style={{ marginBottom: '1rem' }}>
        <input
          placeholder="New board title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit" className="btn">
          Create board
        </button>
      </form>
      {loading ? (
        <p>Loading boards...</p>
      ) : (
        <div className="boards-grid">
          {boards.map((b) => (
            <div key={b._id} className="board-card">
              <Link to={`/board/${b._id}`}>{b.title}</Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
