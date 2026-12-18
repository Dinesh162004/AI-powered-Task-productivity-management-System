import { useEffect, useState } from 'react';
import { Loader2, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { aiApi } from '../../api/aiApi.js';

const DEFAULT_CATEGORIES = ['General', 'Development', 'Work', 'Learning', 'Personal'];

function toDateInputValue(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export default function TaskModal({ open, task, onClose, onSave }) {
  const isEdit = Boolean(task?._id);

  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    status: 'todo',
    category: 'General',
    deadline: '',
    subtasks: [],
    aiGenerated: false,
  });
  const [newSubtask, setNewSubtask] = useState('');
  const [saving, setSaving] = useState(false);
  const [aiDescLoading, setAiDescLoading] = useState(false);
  const [aiStepsLoading, setAiStepsLoading] = useState(false);
  const [error, setError] = useState('');
  const [aiNotice, setAiNotice] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setAiNotice('');
    setNewSubtask('');

    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        priority: task.priority || 'medium',
        status: task.status || 'todo',
        category: task.category || 'General',
        deadline: toDateInputValue(task.deadline),
        subtasks: (task.subtasks || []).map((s) => ({
          _id: s._id,
          title: s.title,
          completed: Boolean(s.completed),
        })),
        aiGenerated: Boolean(task.aiGenerated),
      });
    } else {
      setForm({
        title: '',
        description: '',
        priority: 'medium',
        status: 'todo',
        category: 'General',
        deadline: '',
        subtasks: [],
        aiGenerated: false,
      });
    }
  }, [open, task]);

  if (!open) return null;

  const handleField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      subtasks: [...prev.subtasks, { title: trimmed, completed: false }],
    }));
    setNewSubtask('');
  };

  const handleRemoveSubtask = (index) => {
    setForm((prev) => ({
      ...prev,
      subtasks: prev.subtasks.filter((_, i) => i !== index),
    }));
  };

  const handleAiDescription = async () => {
    if (form.title.trim().length < 2) {
      setError('Enter a task title (at least 2 characters) before generating an AI description.');
      return;
    }
    setError('');
    setAiNotice('');
    setAiDescLoading(true);
    try {
      const res = await aiApi.generateDescription({
        title: form.title.trim(),
        category: form.category,
        priority: form.priority,
      });
      const data = res.data;
      setForm((prev) => ({
        ...prev,
        description: data.description,
        category: data.suggestedCategory || prev.category,
        priority: data.suggestedPriority || prev.priority,
        aiGenerated: true,
      }));
      setAiNotice(
        `AI drafted a description and suggested "${data.suggestedCategory}" (${data.suggestedPriority} priority, ~${data.estimatedMinutes}m).`
      );
    } catch (err) {
      setError(err.message || 'Failed to generate AI description.');
    } finally {
      setAiDescLoading(false);
    }
  };

  const handleAiBreakdown = async () => {
    if (form.title.trim().length < 2) {
      setError('Enter a task title (at least 2 characters) before breaking it into AI steps.');
      return;
    }
    setError('');
    setAiNotice('');
    setAiStepsLoading(true);
    try {
      const res = await aiApi.breakdownTask({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
      });
      const steps = res.data.steps || [];
      setForm((prev) => ({
        ...prev,
        subtasks: steps,
        aiGenerated: true,
      }));
      setAiNotice(`AI generated ${steps.length} actionable steps.`);
    } catch (err) {
      setError(err.message || 'Failed to break down task with AI.');
    } finally {
      setAiStepsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Task title is required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave({
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        status: form.status,
        category: form.category.trim() || 'General',
        deadline: form.deadline ? new Date(`${form.deadline}T23:59:59`).toISOString() : null,
        subtasks: form.subtasks,
        aiGenerated: form.aiGenerated,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <h2>{isEdit ? 'Edit Task' : 'Create New Task'}</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {aiNotice && (
          <div className="alert alert-info">
            <span>{aiNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="task-title">
              Task Title
            </label>
            <input
              id="task-title"
              type="text"
              className="form-control"
              placeholder="e.g., Build REST API authentication module"
              value={form.title}
              onChange={(e) => handleField('title', e.target.value)}
              required
              maxLength={200}
            />
          </div>

          <div className="form-group">
            <div className="form-label">
              <label htmlFor="task-description">Description</label>
              <button
                type="button"
                className="btn btn-ai btn-sm"
                onClick={handleAiDescription}
                disabled={aiDescLoading || aiStepsLoading}
              >
                {aiDescLoading ? <Loader2 size={13} className="spin" /> : <Sparkles size={13} />}
                AI Generate Description
              </button>
            </div>
            <textarea
              id="task-description"
              className="form-control"
              rows={3}
              placeholder="Add details, acceptance criteria, or let AI draft it for you..."
              value={form.description}
              onChange={(e) => handleField('description', e.target.value)}
              maxLength={2000}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="task-priority">
                Priority
              </label>
              <select
                id="task-priority"
                className="form-control"
                value={form.priority}
                onChange={(e) => handleField('priority', e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-status">
                Status
              </label>
              <select
                id="task-status"
                className="form-control"
                value={form.status}
                onChange={(e) => handleField('status', e.target.value)}
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="task-category">
                Category
              </label>
              <input
                id="task-category"
                type="text"
                list="category-presets"
                className="form-control"
                value={form.category}
                onChange={(e) => handleField('category', e.target.value)}
                maxLength={50}
              />
              <datalist id="category-presets">
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="task-deadline">
                Deadline
              </label>
              <input
                id="task-deadline"
                type="date"
                className="form-control"
                value={form.deadline}
                onChange={(e) => handleField('deadline', e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <div className="form-label">
              <span>Actionable Subtasks ({form.subtasks.length})</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleAiBreakdown}
                disabled={aiStepsLoading || aiDescLoading}
              >
                {aiStepsLoading ? <Loader2 size={13} className="spin" /> : <Sparkles size={13} color="#4f46e5" />}
                AI Break Into Steps
              </button>
            </div>

            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Add a subtask step..."
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
              />
              <button type="button" className="btn btn-secondary" onClick={handleAddSubtask}>
                <Plus size={16} />
              </button>
            </div>

            {form.subtasks.length > 0 && (
              <div className="subtasks-box" style={{ marginTop: '0.35rem' }}>
                {form.subtasks.map((sub, idx) => (
                  <div
                    key={`${sub.title}-${idx}`}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}
                  >
                    <span style={{ fontSize: '0.82rem' }}>
                      {idx + 1}. {sub.title}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleRemoveSubtask(idx)}
                      aria-label={`Remove step ${idx + 1}`}
                    >
                      <Trash2 size={13} color="#dc2626" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving && <Loader2 size={15} className="spin" />}
              {isEdit ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

