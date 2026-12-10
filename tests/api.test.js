import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { createApp } from '../server/app.js';

async function startTestServer() {
  const ctx = createApp({ dbPath: ':memory:' });
  await new Promise((resolve) => ctx.httpServer.listen(0, '127.0.0.1', resolve));
  const addr = ctx.httpServer.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  const wsUrl = `ws://127.0.0.1:${addr.port}/ws`;
  return { ...ctx, baseUrl, wsUrl };
}

async function jsonFetch(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

test('Auth, Task CRUD, Authorization isolation, and WebSocket real-time sync', async () => {
  const server = await startTestServer();
  try {
    // 1. Unauthenticated access rejected
    const unauth = await jsonFetch(`${server.baseUrl}/api/tasks`);
    assert.equal(unauth.status, 401);

    // 2. Register User A
    const regA = await jsonFetch(`${server.baseUrl}/api/auth/register`, {
      method: 'POST',
      body: JSON.stringify({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      }),
    });
    assert.equal(regA.status, 201);
    assert.ok(regA.body.token);
    const tokenA = regA.body.token;

    // Newly registered users must start with zero default tasks
    const initialA = await jsonFetch(`${server.baseUrl}/api/tasks`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(initialA.status, 200);
    assert.deepEqual(initialA.body.tasks, []);

    // 3. Register User B
    const regB = await jsonFetch(`${server.baseUrl}/api/auth/register`, {
      method: 'POST',
      body: JSON.stringify({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'password123',
      }),
    });
    assert.equal(regB.status, 201);
    const tokenB = regB.body.token;

    // 4. Connect WebSocket for User A
    const events = [];
    const ws = new WebSocket(`${server.wsUrl}?token=${encodeURIComponent(tokenA)}`);
    await new Promise((resolve, reject) => {
      ws.on('open', resolve);
      ws.on('error', reject);
    });
    ws.on('message', (raw) => {
      events.push(JSON.parse(raw.toString()));
    });

    // 5. Create task as User A
    const created = await jsonFetch(`${server.baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({
        title: 'Launch WebSocket test',
        description: 'Verify live broadcast',
        status: 'in_progress',
        priority: 'high',
        category: 'Engineering',
      }),
    });
    assert.equal(created.status, 201);
    const taskId = created.body.task.id;
    assert.equal(created.body.task.title, 'Launch WebSocket test');

    // 6. Authorization isolation: User B cannot read/modify/delete Alice's task
    const bRead = await jsonFetch(`${server.baseUrl}/api/tasks/${taskId}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(bRead.status, 403);

    const bPatch = await jsonFetch(`${server.baseUrl}/api/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ status: 'done' }),
    });
    assert.equal(bPatch.status, 403);

    const bDelete = await jsonFetch(`${server.baseUrl}/api/tasks/${taskId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(bDelete.status, 403);

    // 7. Update & delete task as User A
    const updated = await jsonFetch(`${server.baseUrl}/api/tasks/${taskId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ status: 'done' }),
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.task.status, 'done');

    const deleted = await jsonFetch(`${server.baseUrl}/api/tasks/${taskId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(deleted.status, 200);

    // Give WebSocket loop a brief moment to deliver all frames
    await new Promise((r) => setTimeout(r, 80));
    ws.close();

    const eventTypes = events.map((e) => e.type);
    assert.ok(eventTypes.includes('task:created'), 'Missing task:created WS event');
    assert.ok(eventTypes.includes('task:updated'), 'Missing task:updated WS event');
    assert.ok(eventTypes.includes('task:deleted'), 'Missing task:deleted WS event');
  } finally {
    server.close();
  }
});

test('Serverless mode (Vercel) health, demo login, and registration', async () => {
  const ctx = createApp({ dbPath: ':memory:', attachWs: false, serveStatic: false });
  await new Promise((resolve) => ctx.httpServer.listen(0, '127.0.0.1', resolve));
  const addr = ctx.httpServer.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const health = await jsonFetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.equal(health.body.realtime, 'serverless');

    const demo = await jsonFetch(`${baseUrl}/api/auth/demo`, { method: 'POST' });
    assert.equal(demo.status, 200);
    assert.ok(demo.body.token);

    const reg = await jsonFetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      body: JSON.stringify({
        name: 'Ash',
        email: 'ash@example.com',
        password: 'password123',
      }),
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.token);
  } finally {
    ctx.close();
  }
});
