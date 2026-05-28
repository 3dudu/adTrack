import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { loadConfig } from '@adtrack/shared';

const router = Router();
const cfg = loadConfig();

// POST /api/v1/auth/login
router.post('/api/v1/auth/login', (req, res) => {
  const { username, password } = req.body || {};

  if (username === cfg.admin.username && password === cfg.admin.password) {
    const token = jwt.sign({ username }, cfg.admin.jwtSecret, { expiresIn: '24h' });
    return res.json({ code: 0, message: 'ok', data: { token } });
  }

  return res.status(401).json({ code: 401, message: 'Invalid credentials' });
});

export default router;
