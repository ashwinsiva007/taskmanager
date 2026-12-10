import { Router } from 'express';
import { ALLOWED_PRIORITIES, ALLOWED_STATUSES } from '../db.js';

function authorizeTaskAccess(task, user) {
  if (!task) {
    return { status: 404, error: 'Task not found' };
  }
  if (task.user_id !== user.id && user.role !== 'admin') {
    return { status: 403, error: 'You do not have permission to access this task' };
  }
  return null;
}

export function createTasksRouter(db, requireAuth, wsHub) {
  const router = Router();
  router.use(requireAuth);

  const getTaskById = db.prepare('SELECT * FROM tasks WHERE id = ?');
  const getNextPosition = db.prepare(
    'SELECT COALESCE(MAX(position), -1) + 1 AS nextPos FROM tasks WHERE user_id = ? AND status = ?'
  );

  router.get('/', (req, res) => {
    const { status, priority, category, search } = req.query;
    const clauses = ['user_id = ?'];
    const params = [req.user.id];

    if (status && status !== 'all') {
      if (!ALLOWED_STATUSES.has(String(status))) {
        return res.status(400).json({ error: 'Invalid status filter' });
      }
      clauses.push('status = ?');
      params.push(String(status));
    }

    if (priority && priority !== 'all') {
      if (!ALLOWED_PRIORITIES.has(String(priority))) {
        return res.status(400).json({ error: 'Invalid priority filter' });
      }
      clauses.push('priority = ?');
      params.push(String(priority));
    }

    if (category && category !== 'all') {
      clauses.push('lower(category) = lower(?)');
      params.push(String(category));
    }

    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      clauses.push('(title LIKE ? OR description LIKE ? OR category LIKE ?)');
      params.push(term, term, term);
    }

    const sql = `
      SELECT * FROM tasks
      WHERE ${clauses.join(' AND ')}
      ORDER BY position ASC, created_at DESC
    `;
    const tasks = db.prepare(sql).all(...params);

    return res.json({ tasks });
  });

  router.post('/', (req, res) => {
    const title = String(req.body?.title || '').trim();
    const description = String(req.body?.description || '').trim();
    const status = String(req.body?.status || 'todo');
    const priority = String(req.body?.priority || 'medium');
    const category = String(req.body?.category || 'General').trim() || 'General';
    const dueDate = req.body?.due_date ? String(req.body.due_date).trim() : null;

    if (!title) {
      return res.status(400).json({ error: 'Task title is required' });
    }
    if (title.length > 160) {
      return res.status(400).json({ error: 'Task title must be 160 characters or fewer' });
    }
    if (!ALLOWED_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Invalid task status' });
    }
    if (!ALLOWED_PRIORITIES.has(priority)) {
      return res.status(400).json({ error: 'Invalid task priority' });
    }

    const { nextPos } = getNextPosition.get(req.user.id, status);
    const result = db
      .prepare(`
        INSERT INTO tasks (user_id, title, description, status, priority, category, due_date, position)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(req.user.id, title, description, status, priority, category, dueDate, nextPos);

    const task = getTaskById.get(Number(result.lastInsertRowid));
    wsHub?.broadcastToUser(req.user.id, { type: 'task:created', task });

    return res.status(201).json({ task });
  });

  router.get('/:id', (req, res) => {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ error: 'Invalid task id' });
    }

    const task = getTaskById.get(taskId);
    const denied = authorizeTaskAccess(task, req.user);
    if (denied) {
      return res.status(denied.status).json({ error: denied.error });
    }

    return res.json({ task });
  });

  router.patch('/:id', (req, res) => {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ error: 'Invalid task id' });
    }

    const existing = getTaskById.get(taskId);
    const denied = authorizeTaskAccess(existing, req.user);
    if (denied) {
      return res.status(denied.status).json({ error: denied.error });
    }

    const title =
      req.body?.title !== undefined ? String(req.body.title).trim() : existing.title;
    const description =
      req.body?.description !== undefined
        ? String(req.body.description).trim()
        : existing.description;
    const status =
      req.body?.status !== undefined ? String(req.body.status) : existing.status;
    const priority =
      req.body?.priority !== undefined ? String(req.body.priority) : existing.priority;
    const category =
      req.body?.category !== undefined
        ? String(req.body.category).trim() || 'General'
        : existing.category;
    const dueDate =
      req.body?.due_date !== undefined
        ? req.body.due_date
          ? String(req.body.due_date).trim()
          : null
        : existing.due_date;
    const position =
      req.body?.position !== undefined && Number.isInteger(Number(req.body.position))
        ? Number(req.body.position)
        : existing.position;

    if (!title) {
      return res.status(400).json({ error: 'Task title cannot be empty' });
    }
    if (!ALLOWED_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Invalid task status' });
    }
    if (!ALLOWED_PRIORITIES.has(priority)) {
      return res.status(400).json({ error: 'Invalid task priority' });
    }

    db.prepare(`
      UPDATE tasks
      SET title = ?,
          description = ?,
          status = ?,
          priority = ?,
          category = ?,
          due_date = ?,
          position = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(title, description, status, priority, category, dueDate, position, taskId);

    const updated = getTaskById.get(taskId);
    wsHub?.broadcastToUser(existing.user_id, { type: 'task:updated', task: updated });

    return res.json({ task: updated });
  });

  router.delete('/:id', (req, res) => {
    const taskId = Number(req.params.id);
    if (!Number.isInteger(taskId) || taskId <= 0) {
      return res.status(400).json({ error: 'Invalid task id' });
    }

    const existing = getTaskById.get(taskId);
    const denied = authorizeTaskAccess(existing, req.user);
    if (denied) {
      return res.status(denied.status).json({ error: denied.error });
    }

    db.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);
    wsHub?.broadcastToUser(existing.user_id, { type: 'task:deleted', taskId });

    return res.json({ ok: true, id: taskId });
  });

  return router;
}
