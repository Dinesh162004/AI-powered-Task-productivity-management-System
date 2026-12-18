import { Task } from '../models/Task.js';
import {
  breakdownTask,
  generateProductivityInsights,
  generateTaskDescription,
} from '../services/aiService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const generateDescriptionHandler = asyncHandler(async (req, res) => {
  const result = await generateTaskDescription(req.body);
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const breakdownTaskHandler = asyncHandler(async (req, res) => {
  const result = await breakdownTask(req.body);
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const getInsightsHandler = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
  const insights = await generateProductivityInsights(tasks);
  res.status(200).json({
    success: true,
    data: insights,
  });
});

