import { Router } from 'express';
import { getOpportunityAnalytics, listSelectionAnalytics } from '../controllers/analyticsController.js';

const router = Router();

router.get('/', listSelectionAnalytics);
router.get('/:opportunityId', getOpportunityAnalytics);

export default router;
