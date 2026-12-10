import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from '../auth.js';
import { pickAvatarColor } from '../db.js';

const STARTER_TASKS = [
  {
    title: 'Design system & color tokens',
    description: 'Review the dark obsidian workspace palette, typography scale, and status badges.',
    status: 'done',
    priority: 'medium',
    category: 'Design',
    daysOffset: -1,
  },
  {
    title: 'Ship real-time WebSocket task sync',
    description: 'Open this workspace in two browser tabs and drag or edit a card to watch live updates.',
    status: 'in_progress',
    priority: 'high',
    category: 'Engineering',
    daysOffset: 1,
  },
  {
    title: 'Prepare sprint demo checklist',
    description: 'Verify authentication, role ownership checks, mobile layout, and task filtering.',
    status: 'review',
    priority: 'urgent',
    category: 'Product',
    daysOffset: 2,
  },
  {
    title: 'Plan next week priorities',
    description: 'Create new tasks with due dates and categories, or archive completed milestones.',
    status: 'todo',
    priority: 'low',
    category: 'Planning',
    daysOffset: 5,
  },
];

function seedStarterTasks(db, userId) {
  const insertTask = db.prepare(`
    INSERT INTO tasks (user_id, title, description, status, priority, category, due_date, position)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  STARTER_TASKS.forEach((t, idx) => {
    const due = new Date(Date.now() + t.daysOffset * 86400000).toISOString().slice(0, 10);
    insertTask.run(userId, t.title, t.description, t.status, t.priority, t.category, due, idx);
  });
}

export function createAuthRouter(db, requireAuth) {
  const router = Router();

  const findByEmail = db.prepare('SELECT * FROM users WHERE lower(email) = lower(?)');
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, avatar_color)
    VALUES (?, ?, ?, ?, ?)
  `);
  const findSafeById = db.prepare(
    'SELECT id, name, email, role, avatar_color, created_at FROM users WHERE id = ?'
  );

  router.post('/register', async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (name.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existing = findByEmail.get(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const avatarColor = pickAvatarColor(email);
    const result = insertUser.run(name, email, passwordHash, 'user', avatarColor);
    const userId = Number(result.lastInsertRowid);

    const user = findSafeById.get(userId);
    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({ user, token });
  });

  router.post('/login', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const userRow = findByEmail.get(email);
    if (!userRow) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = findSafeById.get(userRow.id);
    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.json({ user, token });
  });

  router.post('/demo', async (_req, res) => {
    const demoEmail = 'alex@taskflow.dev';
    let userRow = findByEmail.get(demoEmail);

    if (!userRow) {
      const passwordHash = await bcrypt.hash('DemoPass123!', 10);
      const result = insertUser.run(
        'Alex Mercer',
        demoEmail,
        passwordHash,
        'user',
        pickAvatarColor(demoEmail)
      );
      const userId = Number(result.lastInsertRowid);
      seedStarterTasks(db, userId);
      userRow = findSafeById.get(userId);
    }

    const user = findSafeById.get(userRow.id);
    const token = signAuthToken(user);
    setAuthCookie(res, token);

    return res.json({ user, token });
  });

  router.post('/logout', (_req, res) => {
    clearAuthCookie(res);
    return res.json({ ok: true });
  });

  router.get('/me', requireAuth, (req, res) => {
    return res.json({ user: req.user });
  });

  return router;
}
