import { Router } from 'express';
import {
  createTask,
  deleteTask,
  getTaskById,
  getTasks,
  getTaskStats,
  toggleSubtask,
  updateTask,
} from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateBody, validateQuery } from '../middleware/validateMiddleware.js';
import {
  createTaskSchema,
  taskQuerySchema,
  updateTaskSchema,
} from '../validators/taskValidator.js';

const router = Router();

router.use(protect);

router.get('/stats', getTaskStats);
router.get('/', validateQuery(taskQuerySchema), getTasks);
router.post('/', validateBody(createTaskSchema), createTask);
router.get('/:id', getTaskById);
router.patch('/:id', validateBody(updateTaskSchema), updateTask);
router.put('/:id', validateBody(updateTaskSchema), updateTask);
router.patch('/:id/subtasks/:subtaskId/toggle', toggleSubtask);
router.delete('/:id', deleteTask);

export default router;

