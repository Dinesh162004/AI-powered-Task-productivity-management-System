import { Task } from '../models/Task.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const PRIORITY_WEIGHT = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const getTasks = asyncHandler(async (req, res) => {
  const { search, status, priority, category, overdue, sortBy, sortOrder } = req.validatedQuery;

  const filter = { user: req.user._id };

  if (status && status !== 'all') {
    filter.status = status;
  }
  if (priority && priority !== 'all') {
    filter.priority = priority;
  }
  if (category && category !== 'all') {
    filter.category = category;
  }
  if (overdue === 'true') {
    filter.status = { $ne: 'completed' };
    filter.deadline = { $ne: null, $lt: new Date() };
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
  }

  const direction = sortOrder === 'asc' ? 1 : -1;

  let tasks = await Task.find(filter).sort({ createdAt: -1 }).lean();

  // Sort in JS for custom priority weight and null-last deadline ordering
  tasks.sort((a, b) => {
    if (sortBy === 'priority') {
      return (PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]) * direction;
    }
    if (sortBy === 'deadline') {
      if (!a.deadline && !b.deadline) return 0;
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return (new Date(a.deadline) - new Date(b.deadline)) * direction;
    }
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title) * direction;
    }
    if (sortBy === 'status') {
      return a.status.localeCompare(b.status) * direction;
    }
    return (new Date(a.createdAt) - new Date(b.createdAt)) * direction;
  });

  res.status(200).json({
    success: true,
    count: tasks.length,
    data: { tasks },
  });
});

export const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) {
    throw new AppError('Task not found.', 404);
  }

  res.status(200).json({
    success: true,
    data: { task },
  });
});

export const createTask = asyncHandler(async (req, res) => {
  const task = await Task.create({
    ...req.body,
    user: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    data: { task },
  });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) {
    throw new AppError('Task not found.', 404);
  }

  const allowedFields = [
    'title',
    'description',
    'priority',
    'status',
    'category',
    'deadline',
    'subtasks',
    'aiGenerated',
    'aiSuggestions',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      task[field] = req.body[field];
    }
  }

  await task.save();

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    data: { task },
  });
});

export const toggleSubtask = asyncHandler(async (req, res) => {
  const { id, subtaskId } = req.params;
  const task = await Task.findOne({ _id: id, user: req.user._id });
  if (!task) {
    throw new AppError('Task not found.', 404);
  }

  const subtask = task.subtasks.id(subtaskId);
  if (!subtask) {
    throw new AppError('Subtask not found.', 404);
  }

  subtask.completed = !subtask.completed;
  await task.save();

  res.status(200).json({
    success: true,
    data: { task },
  });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!task) {
    throw new AppError('Task not found.', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
  });
});

export const getTaskStats = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ user: req.user._id }).lean();
  const now = new Date();
  const next48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const byStatus = { todo: 0, in_progress: 0, completed: 0 };
  const byPriority = { low: 0, medium: 0, high: 0, urgent: 0 };
  const categoryMap = new Map();

  let overdue = 0;
  let dueSoon = 0;

  for (const task of tasks) {
    byStatus[task.status] = (byStatus[task.status] || 0) + 1;
    byPriority[task.priority] = (byPriority[task.priority] || 0) + 1;

    const cat = task.category || 'General';
    const currentCat = categoryMap.get(cat) || { name: cat, total: 0, completed: 0 };
    currentCat.total += 1;
    if (task.status === 'completed') currentCat.completed += 1;
    categoryMap.set(cat, currentCat);

    if (task.status !== 'completed' && task.deadline) {
      const deadlineDate = new Date(task.deadline);
      if (deadlineDate < now) {
        overdue += 1;
      } else if (deadlineDate <= next48Hours) {
        dueSoon += 1;
      }
    }
  }

  const total = tasks.length;
  const completed = byStatus.completed;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  res.status(200).json({
    success: true,
    data: {
      stats: {
        total,
        completed,
        inProgress: byStatus.in_progress,
        todo: byStatus.todo,
        overdue,
        dueSoon,
        completionRate,
        byStatus,
        byPriority,
        categories: Array.from(categoryMap.values()).sort((a, b) => b.total - a.total),
      },
    },
  });
});

