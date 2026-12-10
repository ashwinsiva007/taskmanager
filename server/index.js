import os from 'node:os';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT || 3000);
const { httpServer } = createApp();

function getLanUrls(port) {
  const urls = [];
  const nets = os.networkInterfaces();
  for (const entries of Object.values(nets)) {
    for (const net of entries || []) {
      if (net.family === 'IPv4' && !net.internal) {
        urls.push(`http://${net.address}:${port}`);
      }
    }
  }
  return urls;
}

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`TaskFlow server listening on http://localhost:${PORT}`);
  for (const url of getLanUrls(PORT)) {
    console.log(`Network / Mobile URL: ${url}`);
  }
});
