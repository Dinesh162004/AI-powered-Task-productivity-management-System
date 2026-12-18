import { z } from 'zod';
import { TASK_PRIORITIES } from '../models/Task.js';

export const generateDescriptionSchema = z.object({
  title: z
    .string({ required_error: 'Task title is required' })
    .trim()
    .min(2, 'Task title must be at least 2 characters for AI generation')
    .max(200),
  category: z.string().trim().max(50).optional().default('General'),
  priority: z.enum(TASK_PRIORITIES).optional().default('medium'),
  context: z.string().trim().max(500).optional().default(''),
});

export const breakdownTaskSchema = z.object({
  title: z
    .string({ required_error: 'Task title is required' })
    .trim()
    .min(2, 'Task title must be at least 2 characters to break down')
    .max(200),
  description: z.string().trim().max(2000).optional().default(''),
  category: z.string().trim().max(50).optional().default('General'),
});

