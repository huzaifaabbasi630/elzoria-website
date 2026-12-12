import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express from 'express';
import { app } from './lib/app';

const PORT = Number(process.env.PORT) || 3000;

export { app };

export async function startLocalServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ELZORIA server listening on port ${PORT}`);
  });
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  startLocalServer().catch((error: unknown) => {
    console.error('Failed to start ELZORIA server:', error);
    process.exitCode = 1;
  });
}
