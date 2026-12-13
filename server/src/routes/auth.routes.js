import { Router } from 'express';
import {
  login,
  logout,
  me,
  oauthCallback,
  oauthRedirect,
  register,
} from '../controllers/auth.controller.js';
import { ensureDb, optionalAuth } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/me', optionalAuth, me);
router.post('/register', ensureDb, register);
router.post('/login', ensureDb, login);
router.post('/logout', logout);

router.get('/google', oauthRedirect('google'));
router.get('/google/callback', oauthCallback('google'));
router.get('/github', oauthRedirect('github'));
router.get('/github/callback', oauthCallback('github'));

export default router;
