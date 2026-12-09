import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  loadWorkspaceForUser,
  saveWorkspaceForUser,
} from './src/db/workspaceRepository.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import type { AppState } from './src/types/assessment.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env['PORT'] || 3000);

  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/workspace', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const displayName =
        typeof req.user!.name === 'string' ? req.user!.name : undefined;
      const data = await loadWorkspaceForUser(uid, email, displayName);
      res.json(data);
    } catch (error: unknown) {
      console.error('GET /api/workspace error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Gagal mengambil data dari database.';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/workspace', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as { state?: AppState } | undefined;
      const incoming = body?.state;
      if (
        !incoming ||
        !incoming.settings ||
        !Array.isArray(incoming.students) ||
        !Array.isArray(incoming.subjects) ||
        !incoming.classes
      ) {
        res.status(400).json({ error: 'Format payload data rapor tidak valid.' });
        return;
      }

      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const displayName =
        typeof req.user!.name === 'string' ? req.user!.name : undefined;
      const result = await saveWorkspaceForUser(
        uid,
        email,
        displayName,
        incoming
      );
      res.json({ ok: true, updatedAt: result.updatedAt });
    } catch (error: unknown) {
      console.error('PUT /api/workspace error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Gagal menyimpan data ke database.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
