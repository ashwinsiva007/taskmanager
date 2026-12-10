import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import cookieParser from 'cookie-parser';
import { createDatabase } from './db.js';
import { createAuthMiddleware } from './auth.js';
import { attachWebSocketServer } from './ws.js';
import { createAuthRouter } from './routes/auth.js';
import { createTasksRouter } from './routes/tasks.js';

export function createApp({
  dbPath,
  attachWs = true,
  serveStatic = true,
} = {}) {
  const db = createDatabase(dbPath);
  const app = express();
  const httpServer = http.createServer(app);
  const wsHub = attachWs ? attachWebSocketServer(httpServer, db) : null;
  const requireAuth = createAuthMiddleware(db);

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'taskflow',
      realtime: process.env.VERCEL || !attachWs ? 'serverless' : 'websocket',
      time: new Date().toISOString(),
    });
  });

  app.use('/api/auth', createAuthRouter(db, requireAuth));
  app.use('/api/tasks', createTasksRouter(db, requireAuth, wsHub));

  if (serveStatic) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/ws')) {
          return next();
        }
        return res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.use((err, _req, res, _next) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ error: err?.message || 'Internal server error' });
  });

  return {
    app,
    httpServer,
    db,
    wsHub,
    close() {
      wsHub?.close();
      httpServer.close();
      db.close();
    },
  };
}
