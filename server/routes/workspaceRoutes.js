import { Router } from 'express';
import {
  deleteApplication,
  deleteReminder,
  getApplications,
  getNotifications,
  getReminders,
  getSavedOpportunities,
  markAllNotificationsRead,
  markNotificationRead,
  saveOpportunity,
  unsaveOpportunity,
  updateApplication,
  upsertApplication,
  upsertReminder,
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

router.get('/reminders', getReminders);
router.put('/reminders/:opportunityId', upsertReminder);
router.delete('/reminders/:opportunityId', deleteReminder);

router.get('/notifications', getNotifications);
router.patch('/notifications/:id/read', markNotificationRead);
router.post('/notifications/read-all', markAllNotificationsRead);

export default router;
