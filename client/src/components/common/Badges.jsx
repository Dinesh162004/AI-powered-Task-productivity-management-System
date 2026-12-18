import { Calendar, Clock, Flag, Tag } from 'lucide-react';

const STATUS_LABELS = {
  todo: 'To Do',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export function PriorityBadge({ priority }) {
  return (
    <span className={`badge badge-priority-${priority}`}>
      <Flag size={11} />
      {priority}
    </span>
  );
}

export function StatusBadge({ status }) {
  return (
    <span className={`badge badge-status-${status}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function CategoryBadge({ category }) {
  if (!category) return null;
  return (
    <span className="badge badge-category">
      <Tag size={11} />
      {category}
    </span>
  );
}

export function DeadlineBadge({ deadline, status }) {
  if (!deadline) return null;

  const date = new Date(deadline);
  const now = new Date();
  const isOverdue = status !== 'completed' && date < now;
  const formatted = date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });

  return (
    <span className={`badge badge-deadline ${isOverdue ? 'overdue' : ''}`}>
      {isOverdue ? <Clock size={11} /> : <Calendar size={11} />}
      {isOverdue ? `Overdue · ${formatted}` : `Due ${formatted}`}
    </span>
  );
}

