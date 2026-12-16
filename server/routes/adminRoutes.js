import { Router } from 'express';
import {
  createCompany,
  createOpportunity,
  createResearchSource,
  deleteCompany,
  deleteOpportunity,
  detectDuplicates,
  getAdminOverview,
  resolveUserReport,
  triggerResearchRun,
  updateCompany,
  updateOpportunity,
  updateResearchRecord,
} from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/overview', getAdminOverview);
router.post('/companies', createCompany);
router.put('/companies/:id', updateCompany);
router.delete('/companies/:id', deleteCompany);

router.post('/opportunities', createOpportunity);
router.put('/opportunities/:id', updateOpportunity);
router.delete('/opportunities/:id', deleteOpportunity);

router.post('/sources', createResearchSource);

router.post('/research/run', triggerResearchRun);
router.patch('/research/:id', updateResearchRecord);

router.get('/duplicates', detectDuplicates);
router.patch('/reports/:id', resolveUserReport);

export default router;
