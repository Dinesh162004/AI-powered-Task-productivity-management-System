import { Router } from 'express';
import {
  breakdownTaskHandler,
  generateDescriptionHandler,
  getInsightsHandler,
} from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import {
  breakdownTaskSchema,
  generateDescriptionSchema,
} from '../validators/aiValidator.js';

const router = Router();

router.use(protect);

router.post('/generate-description', validateBody(generateDescriptionSchema), generateDescriptionHandler);
router.post('/breakdown', validateBody(breakdownTaskSchema), breakdownTaskHandler);
router.get('/insights', getInsightsHandler);

export default router;

