import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import {
  analyzeCareerAlignment,
  getProfile,
  getSkillsCatalog,
  updateProfile,
  uploadResume,
} from '../controllers/profileController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const allowedMimes = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
]);
const allowedExts = new Set(['.pdf', '.docx', '.doc']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = allowedExts.has(ext) ? ext : '.bin';
    cb(null, `resume-${Date.now()}-${crypto.randomBytes(8).toString('hex')}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!allowedExts.has(ext) || !allowedMimes.has(file.mimetype)) {
      return cb(new Error('Only PDF or Word (.pdf, .docx) resumes up to 5 MB are permitted.'));
    }
    cb(null, true);
  },
});

const router = Router();

router.get('/skills', getSkillsCatalog);
router.get('/', requireAuth, getProfile);
router.put('/', requireAuth, updateProfile);
router.post('/analyze', optionalAuth, analyzeCareerAlignment);
router.post('/resume', requireAuth, (req, res) => {
  upload.single('resume')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Resume upload validation failed.' });
    }
    return uploadResume(req, res);
  });
});

export default router;
