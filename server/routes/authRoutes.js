import { Router } from 'express';
import {
  adminStatus,
  claimAdmin,
  login,
  logout,
  me,
  register,
  updateAccount,
} from '../controllers/authController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);
router.get('/me', optionalAuth, me);
router.get('/admin-status', adminStatus);
router.post('/claim-admin', claimAdmin);
router.patch('/account', requireAuth, updateAccount);

export default router;
