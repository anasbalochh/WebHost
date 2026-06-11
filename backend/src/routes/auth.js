import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { queryOne, execute } from '../db/index.js';
import { signToken } from '../middleware/auth.js';

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/register', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !EMAIL_RE.test(email)) return res.status(400).json({ error: 'a valid email is required' });
    if (!password || password.length < 6) return res.status(400).json({ error: 'password must be at least 6 characters' });

    const exists = await queryOne('SELECT id FROM users WHERE email = $1', [email]);
    if (exists) return res.status(409).json({ error: 'email already registered' });

    const hash = await bcrypt.hash(password, 10);
    const id = uuid();
    // First account to register becomes the admin.
    const countRow = await queryOne('SELECT COUNT(*)::int AS c FROM users');
    const role = countRow.c === 0 ? 'admin' : 'user';

    await execute(
      'INSERT INTO users (id, email, password_hash, role) VALUES ($1, $2, $3, $4)',
      [id, email, hash, role],
    );

    const user = { id, email, role };
    res.json({ token: signToken(user), user });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });

    const row = await queryOne('SELECT * FROM users WHERE email = $1', [email]);
    if (!row) return res.status(401).json({ error: 'invalid credentials' });

    const ok = await bcrypt.compare(password, row.password_hash);
    if (!ok) return res.status(401).json({ error: 'invalid credentials' });

    const user = { id: row.id, email: row.email, role: row.role };
    res.json({ token: signToken(user), user });
  } catch (e) { next(e); }
});

export default router;
