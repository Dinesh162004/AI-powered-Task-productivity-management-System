import { z } from 'zod';
import { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';

const deadlineField = z
  .union([z.string(), z.date(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined || val === null || val === '') return null;
    const parsed = new Date(val);
    return Number.isNaN(parsed.getTime()) ? 'INVALID_DATE' : parsed;
  })
  .refine((val) => val !== 'INVALID_DATE', {
    message: 'Deadline must be a valid date',
  });

const subtaskInputSchema = z.object({
  _id: z.string().optional(),
  title: z.string().trim().min(1, 'Subtask title cannot be empty').max(200),
  completed: z.boolean().optional().default(false),
});

export const createTaskSchema = z.object({
  title: z
    .string({ required_error: 'Task title is required' })
    .trim()
    .min(1, 'Task title cannot be empty')
    .max(200, 'Task title cannot exceed 200 characters'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description cannot exceed 2000 characters')
    .optional()
    .default(''),
  priority: z.enum(TASK_PRIORITIES).optional().default('medium'),
  status: z.enum(TASK_STATUSES).optional().default('todo'),
  category: z
    .string()
    .trim()
    .min(1, 'Category cannot be empty')
    .max(50, 'Category cannot exceed 50 characters')
    .optional()
    .default('General'),
  deadline: deadlineField,
  subtasks: z.array(subtaskInputSchema).max(25).optional().default([]),
  aiGenerated: z.boolean().optional().default(false),
  aiSuggestions: z.array(z.string().trim().max(300)).max(10).optional().default([]),
});

export const updateTaskSchema = createTaskSchema.partial();

export const taskQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['all', ...TASK_STATUSES]).optional().default('all'),
  priority: z.enum(['all', ...TASK_PRIORITIES]).optional().default('all'),
  category: z.string().trim().max(50).optional().default('all'),
  overdue: z.enum(['true', 'false']).optional(),
  sortBy: z
    .enum(['createdAt', 'deadline', 'priority', 'title', 'status'])
    .optional()
    .default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

