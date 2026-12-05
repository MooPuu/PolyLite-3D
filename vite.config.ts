import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

function characterAssetsPlugin(): Plugin {
  const assetsRoot = path.resolve(
    __dirname,
    'Base Meshes Character Starter Kit + Rig v2.9'
  );

  const middleware = (
    req: { url?: string },
    res: {
      statusCode: number;
      setHeader: (k: string, v: string) => void;
      end: (data?: Buffer | string) => void;
    },
    next: () => void
  ) => {
    if (!req.url || !req.url.startsWith('/character-assets/')) {
      return next();
    }
    const relPath = decodeURIComponent(
      req.url.slice('/character-assets/'.length).split('?')[0]
    );
    const fullPath = path.resolve(assetsRoot, relPath);
    if (!fullPath.startsWith(assetsRoot) || !fs.existsSync(fullPath)) {
      res.statusCode = 404;
      res.end('Asset not found');
      return;
    }
    const stat = fs.statSync(fullPath);
    if (!stat.isFile()) {
      res.statusCode = 404;
      res.end('Not a file');
      return;
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.end(fs.readFileSync(fullPath));
  };

  return {
    name: 'character-assets-server',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  plugins: [react(), characterAssetsPlugin()],
  server: {
    port: 5173,
    open: false,
  },
});
