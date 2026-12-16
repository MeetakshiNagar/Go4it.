import { Router } from 'express';
import {
  compareOpportunities,
  getDashboardSummary,
  getOpportunityDetail,
  listOpportunities,
  submitUserReport,
} from '../controllers/opportunityController.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, listOpportunities);
router.get('/dashboard', optionalAuth, getDashboardSummary);
router.get('/compare', optionalAuth, compareOpportunities);
router.get('/:idOrSlug', optionalAuth, getOpportunityDetail);
router.post('/:id/report', optionalAuth, submitUserReport);

export default router;
