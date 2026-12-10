import { WebSocketServer } from 'ws';
import { AUTH_COOKIE_NAME, verifyAuthToken } from './auth.js';

function parseCookies(cookieHeader = '') {
  const cookies = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

/**
 * Attaches an authenticated WebSocket server at /ws on the HTTP server.
 * Broadcasts real-time task mutations to all connected sockets for that user.
 */
export function attachWebSocketServer(httpServer, db) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const clientsByUser = new Map();
  const findUserStmt = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?');

  function sendJson(ws, payload) {
    if (ws.readyState === ws.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function broadcastPresence(userId) {
    const sockets = clientsByUser.get(userId);
    const count = sockets ? sockets.size : 0;
    if (!sockets) return;
    for (const client of sockets) {
      sendJson(client, { type: 'presence', connections: count });
    }
  }

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/ws', 'http://localhost');
    const cookies = parseCookies(req.headers.cookie || '');
    const token = url.searchParams.get('token') || cookies[AUTH_COOKIE_NAME];

    if (!token) {
      ws.close(4001, 'Authentication required');
      return;
    }

    let user;
    try {
      const payload = verifyAuthToken(token);
      user = findUserStmt.get(Number(payload.sub));
      if (!user) {
        ws.close(4001, 'Invalid user');
        return;
      }
    } catch {
      ws.close(4001, 'Invalid token');
      return;
    }

    ws.userId = user.id;
    ws.isAlive = true;

    if (!clientsByUser.has(user.id)) {
      clientsByUser.set(user.id, new Set());
    }
    clientsByUser.get(user.id).add(ws);

    sendJson(ws, {
      type: 'connected',
      userId: user.id,
      connections: clientsByUser.get(user.id).size,
    });
    broadcastPresence(user.id);

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg?.type === 'ping') {
          sendJson(ws, { type: 'pong', ts: Date.now() });
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    ws.on('close', () => {
      const sockets = clientsByUser.get(user.id);
      if (sockets) {
        sockets.delete(ws);
        if (sockets.size === 0) {
          clientsByUser.delete(user.id);
        } else {
          broadcastPresence(user.id);
        }
      }
    });
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);

  wss.on('close', () => {
    clearInterval(heartbeat);
  });

  return {
    broadcastToUser(userId, event) {
      const sockets = clientsByUser.get(userId);
      if (!sockets) return;
      for (const client of sockets) {
        sendJson(client, event);
      }
    },
    close() {
      clearInterval(heartbeat);
      wss.close();
    },
  };
}
