import { useEffect, useMemo, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/tasks';

const initialForm = {
  title: '',
  description: '',
  priority: 'medium',
  status: 'todo',
  dueDate: ''
};

const statusOptions = ['todo', 'in-progress', 'review', 'done'];
const priorityOptions = ['low', 'medium', 'high'];

const formatDate = (value) => {
  if (!value) return 'No due date';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No due date';

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

const calculateStats = (tasks) => {
  const total = tasks.length;
  const done = tasks.filter((task) => task.status === 'done').length;
  const inProgress = tasks.filter((task) => task.status === 'in-progress').length;
  const overdue = tasks.filter((task) => {
    if (!task.dueDate || task.status === 'done') return false;
    return new Date(task.dueDate) < new Date();
  }).length;

  return { total, done, inProgress, overdue };
};

function App() {
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadTasks = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(API_BASE);
      if (!response.ok) {
        throw new Error('Unable to fetch tasks');
      }

      const data = await response.json();
      setTasks(data);
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch = `${task.title} ${task.description}`
        .toLowerCase()
        .includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tasks, search, statusFilter, priorityFilter]);

  const stats = useMemo(() => calculateStats(tasks), [tasks]);

  const handleCreateOrUpdate = async (event) => {
    event.preventDefault();

    const payload = {
      ...form,
      dueDate: form.dueDate || null
    };

    try {
      const method = editingId ? 'PUT' : 'POST';
      const url = editingId ? `${API_BASE}/${editingId}` : API_BASE;
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error('Failed to save task');
      }

      setForm(initialForm);
      setEditingId(null);
      await loadTasks();
    } catch (err) {
      setError(err.message || 'Unable to save task');
    }
  };

  const handleDelete = async (id) => {
    try {
      const response = await fetch(`${API_BASE}/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Failed to delete task');
      }

      await loadTasks();
    } catch (err) {
      setError(err.message || 'Unable to delete task');
    }
  };

  const startEdit = (task) => {
    setEditingId(task._id);
    setForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : ''
    });
  };

  const handleStatusChange = async (task, nextStatus) => {
    try {
      const response = await fetch(`${API_BASE}/${task._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });

      if (!response.ok) {
        throw new Error('Failed to update status');
      }

      await loadTasks();
    } catch (err) {
      setError(err.message || 'Unable to update task status');
    }
  };

  return (
    <div className="page-shell">
      <header className="hero-panel">
        <div>
          <p className="eyebrow">Task dashboard</p>
          <h1>Track progress, priorities, and deadlines in one place.</h1>
          <p className="hero-copy">
            Create tasks, update their status, and quickly review what is due next.
          </p>
        </div>
        <div className="hero-stats">
          <div>
            <strong>{stats.total}</strong>
            <span>Total tasks</span>
          </div>
          <div>
            <strong>{stats.inProgress}</strong>
            <span>In progress</span>
          </div>
          <div>
            <strong>{stats.done}</strong>
            <span>Completed</span>
          </div>
          <div>
            <strong>{stats.overdue}</strong>
            <span>Overdue</span>
          </div>
        </div>
      </header>

      <section className="content-grid">
        <form className="panel form-panel" onSubmit={handleCreateOrUpdate}>
          <div className="panel-header">
            <div>
              <p className="eyebrow">Quick capture</p>
              <h2>{editingId ? 'Update task' : 'Add a new task'}</h2>
            </div>
            {editingId ? (
              <button type="button" className="secondary-btn" onClick={() => {
                setEditingId(null);
                setForm(initialForm);
              }}>
                Cancel edit
              </button>
            ) : null}
          </div>

          <label>
            Title
            <input
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="Design onboarding flow"
              required
            />
          </label>

          <label>
            Description
            <textarea
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              rows="4"
              placeholder="Add notes about the task"
            />
          </label>

          <div className="inline-fields">
            <label>
              Status
              <select
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value })}
              >
                {statusOptions.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>

            <label>
              Priority
              <select
                value={form.priority}
                onChange={(event) => setForm({ ...form, priority: event.target.value })}
              >
                {priorityOptions.map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
          </div>

          <label>
            Due date
            <input
              type="date"
              value={form.dueDate}
              onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
            />
          </label>

          <button type="submit" className="primary-btn">
            {editingId ? 'Save changes' : 'Create task'}
          </button>
        </form>

        <div className="panel filter-panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Filters</p>
              <h2>Focus the board</h2>
            </div>
          </div>

          <label>
            Search tasks
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title or description"
            />
          </label>

          <label>
            Status
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">All statuses</option>
              {statusOptions.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </label>

          <label>
            Priority
            <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
              <option value="all">All priorities</option>
              {priorityOptions.map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="panel tasks-panel">
        <div className="panel-header">
          <div>
            <p className="eyebrow">Board</p>
            <h2>Tasks</h2>
          </div>
          <span>{filteredTasks.length} visible</span>
        </div>

        {error ? <p className="error-text">{error}</p> : null}

        {loading ? (
          <p className="empty-state">Loading tasks...</p>
        ) : filteredTasks.length === 0 ? (
          <p className="empty-state">No tasks match the current filters.</p>
        ) : (
          <div className="task-grid">
            {filteredTasks.map((task) => (
              <article key={task._id} className="task-card">
                <div className="task-card-top">
                  <div>
                    <p className="task-priority">{task.priority}</p>
                    <h3>{task.title}</h3>
                  </div>
                  <span className={`chip ${task.status}`}>{task.status}</span>
                </div>

                <p className="task-description">{task.description || 'No description provided.'}</p>

                <div className="task-meta">
                  <span>Due: {formatDate(task.dueDate)}</span>
                  <span>Updated: {new Date(task.updatedAt).toLocaleDateString()}</span>
                </div>

                <div className="task-actions">
                  <select
                    value={task.status}
                    onChange={(event) => handleStatusChange(task, event.target.value)}
                  >
                    {statusOptions.map((value) => (
                      <option key={value} value={value}>{value}</option>
                    ))}
                  </select>

                  <button type="button" className="secondary-btn" onClick={() => startEdit(task)}>
                    Edit
                  </button>
                  <button type="button" className="danger-btn" onClick={() => handleDelete(task._id)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default App;
