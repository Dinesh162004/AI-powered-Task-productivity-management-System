import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Loader2,
  Pencil,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CategoryBadge,
  DeadlineBadge,
  PriorityBadge,
  StatusBadge,
} from '../common/Badges.jsx';

export default function TaskCard({
  task,
  isFocused,
  onToggleComplete,
  onToggleSubtask,
  onEdit,
  onDelete,
  onAiBreakdown,
}) {
  const [breakingDown, setBreakingDown] = useState(false);
  const [aiError, setAiError] = useState('');

  const isCompleted = task.status === 'completed';
  const subtasks = task.subtasks || [];
  const completedSubtasks = subtasks.filter((s) => s.completed).length;

  const handleBreakdownClick = async () => {
    setAiError('');
    setBreakingDown(true);
    try {
      await onAiBreakdown(task);
    } catch (err) {
      setAiError(err.message || 'AI breakdown failed');
    } finally {
      setBreakingDown(false);
    }
  };

  return (
    <article
      id={`task-${task._id}`}
      className={`card task-card ${isCompleted ? 'is-completed' : ''} ${isFocused ? 'is-focused' : ''}`}
    >
      <div className="task-card-header">
        <div className="task-title-row">
          <button
            type="button"
            className={`status-check-btn ${isCompleted ? 'completed' : ''}`}
            onClick={() => onToggleComplete(task)}
            aria-label={isCompleted ? 'Mark task as to do' : 'Mark task as completed'}
            title={isCompleted ? 'Reopen task' : 'Complete task'}
          >
            {isCompleted ? <CheckCircle2 size={20} /> : <Circle size={20} />}
          </button>
          <h3 className="task-title">{task.title}</h3>
        </div>

        <div style={{ display: 'flex', gap: '0.2rem' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onEdit(task)}
            aria-label={`Edit ${task.title}`}
            title="Edit task"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onDelete(task)}
            aria-label={`Delete ${task.title}`}
            title="Delete task"
            style={{ color: 'var(--danger)' }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {task.description && <p className="task-description">{task.description}</p>}

      <div className="task-badges">
        <PriorityBadge priority={task.priority} />
        <StatusBadge status={task.status} />
        <CategoryBadge category={task.category} />
        <DeadlineBadge deadline={task.deadline} status={task.status} />
      </div>

      {subtasks.length > 0 && (
        <div className="subtasks-box">
          <div className="subtasks-header">
            <span>Action Steps</span>
            <span>
              {completedSubtasks}/{subtasks.length}
            </span>
          </div>
          {subtasks.map((sub) => (
            <label key={sub._id || sub.title} className={`subtask-item ${sub.completed ? 'done' : ''}`}>
              <input
                type="checkbox"
                checked={sub.completed}
                onChange={() => onToggleSubtask(task._id, sub._id)}
              />
              <span>{sub.title}</span>
            </label>
          ))}
        </div>
      )}

      {aiError && (
        <div className="alert alert-error" style={{ padding: '0.45rem 0.65rem', fontSize: '0.78rem' }}>
          <span>{aiError}</span>
        </div>
      )}

      <div className="task-card-footer">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleBreakdownClick}
          disabled={breakingDown}
        >
          {breakingDown ? <Loader2 size={13} className="spin" /> : <Sparkles size={13} color="#4f46e5" />}
          {subtasks.length > 0 ? 'Regenerate AI Steps' : 'AI Break Into Steps'}
        </button>

        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
          {new Date(task.createdAt).toLocaleDateString()}
        </span>
      </div>
    </article>
  );
}

