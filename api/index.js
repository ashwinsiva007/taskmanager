import { createApp } from '../server/app.js';

// Reuse the Express app & SQLite connection across warm Vercel invocations
const globalForApp = globalThis;
if (!globalForApp.__taskflowApp) {
  const { app } = createApp({ attachWs: false, serveStatic: false });
  globalForApp.__taskflowApp = app;
}

export default globalForApp.__taskflowApp;
