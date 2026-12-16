import { Router } from 'express';
import {
  deleteApplication,
  getApplications,
  getNotifications,
  getSavedOpportunities,
  markAllNotificationsRead,
  markNotificationRead,
  saveOpportunity,
  unsaveOpportunity,
  updateApplication,
  upsertApplication,
} from '../controllers/workspaceController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/saved', getSavedOpportunities);
router.post('/saved/:opportunityId', saveOpportunity);
router.delete('/saved/:opportunityId', unsaveOpportunity);

router.get('/applications', getApplications);
router.post('/applications', upsertApplication);
router.patch('/applications/:id', updateApplication);
router.delete('/applications/:id', deleteApplication);

router.get('/notifications', getNotifications);
router.patch('/notifications/:id/read', markNotificationRead);
router.post('/notifications/read-all', markAllNotificationsRead);

export default router;
