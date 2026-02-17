import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';
import { boards as boardsApi, tasks as tasksApi, lists as listsApi, activities as activitiesApi, users as usersApi } from '../api';
import TaskModal from '../components/TaskModal';
import ActivityPanel from '../components/ActivityPanel';

const socketUrl = import.meta.env.VITE_SOCKET_URL || (typeof window !== 'undefined' && window.location.port === '5173' ? 'http://localhost:3001' : window.location.origin);
const socket = io(socketUrl, { path: '/socket.io', autoConnect: true });

export default function BoardPage() {
  const { boardId } = useParams();
  const { user } = useAuth();
  const [board, setBoard] = useState(null);
  const [lists, setLists] = useState([]);
  const [tasksByList, setTasksByList] = useState({});
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searchPage, setSearchPage] = useState(1);
  const [taskModal, setTaskModal] = useState(null);
  const [editingListId, setEditingListId] = useState(null);
  const [newListTitle, setNewListTitle] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState({});

  const loadBoard = useCallback(() => {
    if (!boardId) return;
    boardsApi.get(boardId).then((r) => {
      setBoard(r.data.board);
      setLists(r.data.lists);
    });
  }, [boardId]);

  const loadTasks = useCallback(() => {
    if (!boardId) return;
    tasksApi.list({ boardId, limit: 500 }).then((r) => {
      const byList = {};
      r.data.tasks.forEach((t) => {
        byList[t.listId] = byList[t.listId] || [];
        byList[t.listId].push(t);
      });
      setTasksByList(byList);
    });
  }, [boardId]);

  const loadUsers = useCallback(() => {
    usersApi.list().then((r) => setUsers(r.data));
  }, []);

  useEffect(() => {
    loadBoard();
    loadTasks();
    loadUsers();
  }, [loadBoard, loadTasks, loadUsers]);

  useEffect(() => {
    if (!boardId) return;
    socket.emit('board:join', boardId);
    socket.on('task:created', () => loadTasks());
    socket.on('task:updated', () => loadTasks());
    socket.on('task:deleted', () => loadTasks());
    return () => {
      socket.emit('board:leave', boardId);
      socket.off('task:created');
      socket.off('task:updated');
      socket.off('task:deleted');
    };
  }, [boardId, loadTasks]);

  useEffect(() => {
    if (!search.trim()) {
      setSearchResults(null);
      return;
    }
    tasksApi.list({ boardId, search: search.trim(), page: searchPage, limit: 10 }).then((r) => {
      setSearchResults(r.data);
    });
  }, [boardId, search, searchPage]);

  const onDragEnd = (result) => {
    if (!result.destination) return;
    const { draggableId, destination } = result;
    const taskId = draggableId.replace('task-', '');
    tasksApi.update(taskId, { listId: destination.droppableId.replace('list-', '') }).then(() => loadTasks());
  };

  const addList = (e) => {
    e.preventDefault();
    if (!newListTitle.trim()) return;
    listsApi.create({ boardId, title: newListTitle.trim() }).then(() => {
      setNewListTitle('');
      loadBoard();
    });
  };

  const renameList = (listId, title) => {
    listsApi.rename(listId, { title }).then(() => loadBoard());
    setEditingListId(null);
  };

  const addTask = (listId) => {
    const title = (newTaskTitle[listId] || '').trim();
    if (!title) return;
    tasksApi.create({ boardId, listId, title }).then(() => {
      setNewTaskTitle((prev) => ({ ...prev, [listId]: '' }));
      loadTasks();
    });
  };

  const openTask = (task) => setTaskModal(task);
  const closeTask = () => setTaskModal(null);
  const onTaskUpdated = () => {
    loadTasks();
    closeTask();
  };

  if (!board) return <div className="app">Loading...</div>;

  return (
    <div className="app board-page">
      <header className="header">
        <div>
          <Link to="/">← Boards</Link>
          <h2 style={{ margin: '0.25rem 0 0' }}>{board.title}</h2>
        </div>
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search tasks by title"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setSearchPage(1); }}
          />
        </div>
      </header>

      {searchResults && (
        <div className="panel">
          <h4>Search results</h4>
          {searchResults.tasks.length === 0 ? (
            <p>No tasks found.</p>
          ) : (
            <>
              {searchResults.tasks.map((t) => (
                <div key={t._id} className="activity-item">
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => openTask(t)}>
                    {t.title}
                  </button>
                  {t.assignedTo && <span className="user-badge"> → {t.assignedTo.name}</span>}
                </div>
              ))}
              <div className="pagination">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  disabled={searchPage <= 1}
                  onClick={() => setSearchPage((p) => p - 1)}
                >
                  Prev
                </button>
                <span>Page {searchPage} (total {searchResults.total})</span>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  disabled={searchPage * searchResults.limit >= searchResults.total}
                  onClick={() => setSearchPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="lists-row">
          {lists.map((list) => (
            <div key={list._id} className="list">
              <div className="list-header">
                {editingListId === list._id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      renameList(list._id, e.target.title.value);
                    }}
                    style={{ display: 'flex', gap: '0.25rem', flex: 1 }}
                  >
                    <input
                      name="title"
                      defaultValue={list.title}
                      autoFocus
                      onBlur={(e) => renameList(list._id, e.target.value)}
                    />
                  </form>
                ) : (
                  <h3 onDoubleClick={() => setEditingListId(list._id)}>{list.title}</h3>
                )}
              </div>
              <Droppable droppableId={`list-${list._id}`}>
                {(provided) => (
                  <div ref={provided.innerRef} {...provided.droppableProps} className="task-list">
                    {(tasksByList[list._id] || []).map((task, idx) => (
                      <Draggable key={task._id} draggableId={`task-${task._id}`} index={idx}>
                        {(p) => (
                          <div
                            ref={p.innerRef}
                            {...p.draggableProps}
                            {...p.dragHandleProps}
                            className="task"
                            onClick={() => openTask(task)}
                          >
                            <div>{task.title}</div>
                            {task.assignedTo && (
                              <small className="user-badge">Assigned: {task.assignedTo.name}</small>
                            )}
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
              <form
                className="form-inline"
                onSubmit={(e) => {
                  e.preventDefault();
                  addTask(list._id);
                }}
              >
                <input
                  placeholder="Add task"
                  value={newTaskTitle[list._id] || ''}
                  onChange={(e) => setNewTaskTitle((prev) => ({ ...prev, [list._id]: e.target.value }))}
                />
                <button type="submit" className="btn btn-sm">Add</button>
              </form>
            </div>
          ))}
          <div className="list" style={{ minWidth: '200px' }}>
            <form onSubmit={addList} className="form-inline">
              <input
                placeholder="New list title"
                value={newListTitle}
                onChange={(e) => setNewListTitle(e.target.value)}
              />
              <button type="submit" className="btn btn-sm">Add list</button>
            </form>
          </div>
        </div>
      </DragDropContext>

      <ActivityPanel boardId={boardId} />

      {taskModal && (
        <TaskModal
          task={taskModal}
          users={users}
          onClose={closeTask}
          onUpdated={onTaskUpdated}
        />
      )}
    </div>
  );
}
