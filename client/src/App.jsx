import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { aiApi } from './api/aiApi.js';
import { tasksApi } from './api/tasksApi.js';
import AuthPage from './components/auth/AuthPage.jsx';
import ConfirmDialog from './components/common/ConfirmDialog.jsx';
import AiInsightsPanel from './components/dashboard/AiInsightsPanel.jsx';
import StatsOverview from './components/dashboard/StatsOverview.jsx';
import Navbar from './components/layout/Navbar.jsx';
import TaskList from './components/tasks/TaskList.jsx';
import TaskModal from './components/tasks/TaskModal.jsx';
import TaskToolbar from './components/tasks/TaskToolbar.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';

const DEFAULT_FILTERS = {
  search: '',
  status: 'all',
  priority: 'all',
  category: 'all',
  overdue: false,
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [insights, setInsights] = useState(null);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [insightsLoading, setInsightsLoading] = useState(true);

  const [tasksError, setTasksError] = useState('');
  const [insightsError, setInsightsError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [deletingLoading, setDeletingLoading] = useState(false);
  const [focusedTaskId, setFocusedTaskId] = useState(null);

  const fetchTasks = useCallback(async () => {
    setTasksLoading(true);
    setTasksError('');
    try {
      const res = await tasksApi.list({
        search: filters.search.trim() || undefined,
        status: filters.status,
        priority: filters.priority,
        category: filters.category,
        overdue: filters.overdue ? 'true' : undefined,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      });
      setTasks(res.data.tasks);
    } catch (err) {
      setTasksError(err.message || 'Failed to load tasks.');
    } finally {
      setTasksLoading(false);
    }
  }, [filters]);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await tasksApi.getStats();
      setStats(res.data.stats);
    } catch {
      // Stats errors are non-fatal; task list handles primary error surfacing.
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchInsights = useCallback(async () => {
    setInsightsLoading(true);
    setInsightsError('');
    try {
      const res = await aiApi.getInsights();
      setInsights(res.data);
    } catch (err) {
      setInsightsError(err.message || 'Unable to load AI insights.');
    } finally {
      setInsightsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTasks();
    }, filters.search ? 220 : 0);
    return () => clearTimeout(timer);
  }, [fetchTasks, filters.search]);

  useEffect(() => {
    fetchStats();
    fetchInsights();
  }, [fetchStats, fetchInsights]);

  const refreshMetadata = useCallback(() => {
    fetchStats();
    fetchInsights();
  }, [fetchStats, fetchInsights]);

  const categories = useMemo(() => {
    const set = new Set((stats?.categories || []).map((c) => c.name));
    tasks.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set).sort();
  }, [stats, tasks]);

  const handleChangeFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const hasFilters = Boolean(
    filters.search ||
      filters.status !== 'all' ||
      filters.priority !== 'all' ||
      filters.category !== 'all' ||
      filters.overdue
  );

  const handleOpenNewModal = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const handleSaveTask = async (payload) => {
    if (editingTask?._id) {
      await tasksApi.update(editingTask._id, payload);
    } else {
      await tasksApi.create(payload);
    }
    await fetchTasks();
    refreshMetadata();
  };

  const handleToggleComplete = async (task) => {
    const nextStatus = task.status === 'completed' ? 'todo' : 'completed';
    await tasksApi.update(task._id, { status: nextStatus });
    await fetchTasks();
    refreshMetadata();
  };

  const handleToggleSubtask = async (taskId, subtaskId) => {
    const res = await tasksApi.toggleSubtask(taskId, subtaskId);
    setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data.task : t)));
  };

  const handleAiBreakdownCard = async (task) => {
    const aiRes = await aiApi.breakdownTask({
      title: task.title,
      description: task.description,
      category: task.category,
    });
    const updatedRes = await tasksApi.update(task._id, {
      subtasks: aiRes.data.steps,
      aiGenerated: true,
    });
    setTasks((prev) => prev.map((t) => (t._id === task._id ? updatedRes.data.task : t)));
    fetchInsights();
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    setDeletingLoading(true);
    try {
      await tasksApi.remove(deletingTask._id);
      setDeletingTask(null);
      await fetchTasks();
      refreshMetadata();
    } finally {
      setDeletingLoading(false);
    }
  };

  const handleFocusTask = (taskId) => {
    setFocusedTaskId(taskId);
    const el = document.getElementById(`task-${taskId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTimeout(() => setFocusedTaskId(null), 3000);
  };

  return (
    <div>
      <Navbar onNewTask={handleOpenNewModal} />

      <main className="container">
        <div className="dashboard-top-grid">
          <StatsOverview stats={stats} loading={statsLoading} />
          <AiInsightsPanel
            insights={insights}
            loading={insightsLoading}
            error={insightsError}
            onRefresh={fetchInsights}
            onFocusTask={handleFocusTask}
          />
        </div>

        <TaskToolbar
          filters={filters}
          categories={categories}
          onChangeFilter={handleChangeFilter}
          onResetFilters={handleResetFilters}
          onNewTask={handleOpenNewModal}
        />

        <TaskList
          tasks={tasks}
          loading={tasksLoading}
          error={tasksError}
          focusedTaskId={focusedTaskId}
          hasFilters={hasFilters}
          onRetry={fetchTasks}
          onResetFilters={handleResetFilters}
          onNewTask={handleOpenNewModal}
          onToggleComplete={handleToggleComplete}
          onToggleSubtask={handleToggleSubtask}
          onEdit={handleOpenEditModal}
          onDelete={setDeletingTask}
          onAiBreakdown={handleAiBreakdownCard}
        />
      </main>

      <TaskModal
        open={modalOpen}
        task={editingTask}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        title="Delete Task"
        message={`Are you sure you want to delete "${deletingTask?.title}"? This action cannot be undone.`}
        loading={deletingLoading}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTask(null)}
      />
    </div>
  );
}

function AppGate() {
  const { user, initializing } = useAuth();

  if (initializing) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-muted)' }}>
          <Loader2 size={22} className="spin" />
          <span>Loading TaskFlow AI...</span>
        </div>
      </div>
    );
  }

  return user ? <Dashboard /> : <AuthPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppGate />
    </AuthProvider>
  );
}

