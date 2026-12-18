import { ClipboardList, Plus } from 'lucide-react';
import TaskCard from './TaskCard.jsx';

export default function TaskList({
  tasks,
  loading,
  error,
  focusedTaskId,
  hasFilters,
  onRetry,
  onResetFilters,
  onNewTask,
  onToggleComplete,
  onToggleSubtask,
  onEdit,
  onDelete,
  onAiBreakdown,
}) {
  if (error) {
    return (
      <div className="alert alert-error" role="alert">
        <span>{error}</span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="task-grid">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div className="skeleton" style={{ height: 22, width: '70%' }} />
            <div className="skeleton" style={{ height: 42 }} />
            <div className="skeleton" style={{ height: 22, width: '55%' }} />
            <div className="skeleton" style={{ height: 32 }} />
          </div>
        ))}
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <section className="card empty-state">
        <div className="empty-state-icon">
          <ClipboardList size={28} />
        </div>
        <h3 style={{ margin: 0 }}>
          {hasFilters ? 'No matching tasks found' : 'No tasks yet'}
        </h3>
        <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 420, fontSize: '0.9rem' }}>
          {hasFilters
            ? 'Try adjusting your search query or clearing active filters.'
            : 'Create your first task and use AI assistance to draft descriptions and break complex work into clear steps.'}
        </p>
        <div style={{ display: 'flex', gap: '0.6rem', marginTop: '0.35rem' }}>
          {hasFilters ? (
            <button type="button" className="btn btn-secondary" onClick={onResetFilters}>
              Clear Filters
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onNewTask}>
              <Plus size={16} />
              Create Your First Task
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="task-grid" aria-label="Task list">
      {tasks.map((task) => (
        <TaskCard
          key={task._id}
          task={task}
          isFocused={focusedTaskId === task._id}
          onToggleComplete={onToggleComplete}
          onToggleSubtask={onToggleSubtask}
          onEdit={onEdit}
          onDelete={onDelete}
          onAiBreakdown={onAiBreakdown}
        />
      ))}
    </section>
  );
}

