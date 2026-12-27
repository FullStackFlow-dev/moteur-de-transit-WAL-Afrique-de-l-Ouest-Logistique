import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { getEnvConfig, setActiveEnv } from './server/config.js';
import {
  buildGold,
  generateBronze,
  getGoldKpis,
  getPipelineStatus,
  getTableCatalog,
  queryTable,
  runFullPipeline,
  transformSilver,
  validatePipeline,
} from './server/pipeline.js';
import { SCALE_PRESETS } from './server/referenceData.js';
import type { LayerName } from './server/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = __dirname.endsWith('dist-server') ? path.resolve(__dirname, '..') : __dirname;

const app = express();
app.use(express.json());

const scaleSchema = z.object({
  scale: z.enum(['small', 'standard', 'large']).default('standard'),
  seed: z.number().int().min(1).max(999999).default(42),
});

const envSchema = z.object({
  env: z.enum(['local', 'dev', 'prod']),
});

app.get('/api/config', (_req, res) => {
  res.json({
    config: getEnvConfig(),
    presets: Object.values(SCALE_PRESETS),
    tables: getTableCatalog(),
  });
});

app.post('/api/config/env', (req, res) => {
  const parsed = envSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Environnement invalide (local, dev ou prod).' });
  }
  const config = setActiveEnv(parsed.data.env);
  return res.json({ config });
});

app.get('/api/pipeline/status', (_req, res) => {
  res.json(getPipelineStatus());
});

app.post('/api/pipeline/generate-bronze', (req, res) => {
  const parsed = scaleSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: 'Paramètres de génération invalides.' });
  }
  try {
    const status = generateBronze(parsed.data.scale, parsed.data.seed);
    return res.json(status);
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Erreur Bronze' });
  }
});

app.post('/api/pipeline/transform-silver', (_req, res) => {
  try {
    const status = transformSilver();
    return res.json(status);
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur Silver' });
  }
});

app.post('/api/pipeline/build-gold', (_req, res) => {
  try {
    const status = buildGold();
    return res.json(status);
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur Gold' });
  }
});

app.post('/api/pipeline/run-all', (req, res) => {
  const parsed = scaleSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: 'Paramètres de pipeline invalides.' });
  }
  try {
    const status = runFullPipeline(parsed.data.scale, parsed.data.seed);
    return res.json(status);
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Erreur pipeline' });
  }
});

app.get('/api/pipeline/validate', (_req, res) => {
  try {
    const report = validatePipeline();
    return res.json({ report, status: getPipelineStatus() });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Erreur validation' });
  }
});

app.get('/api/gold/kpis', (_req, res) => {
  res.json(getGoldKpis());
});

app.get('/api/tables/:layer/:table', (req, res) => {
  const layer = req.params.layer.toLowerCase();
  if (layer !== 'bronze' && layer !== 'silver' && layer !== 'gold') {
    return res.status(400).json({ error: 'Couche invalide (bronze, silver ou gold).' });
  }
  const table = req.params.table.toLowerCase();
  const search = typeof req.query.search === 'string' ? req.query.search : '';
  const page = Number(req.query.page ?? 1);
  const pageSize = Number(req.query.pageSize ?? 25);

  const result = queryTable(layer as LayerName, table, {
    search,
    page: Number.isFinite(page) ? page : 1,
    pageSize: Number.isFinite(pageSize) ? pageSize : 25,
  });

  if (!result) {
    return res.status(404).json({ error: `Table introuvable : ${layer}.${table}` });
  }
  return res.json(result);
});

app.get('/api/sql', async (_req, res) => {
  try {
    const layers = ['bronze', 'silver', 'gold'] as const;
    const files: Array<{ layer: string; filename: string; content: string }> = [];
    for (const layer of layers) {
      const dir = path.join(ROOT_DIR, 'sql', layer);
      try {
        const entries = (await fs.readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
        for (const filename of entries) {
          const content = await fs.readFile(path.join(dir, filename), 'utf-8');
          files.push({ layer, filename, content });
        }
      } catch {
        // Ignore missing directory
      }
    }
    return res.json({ files });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Erreur lecture SQL' });
  }
});

app.get('/api/docs', async (_req, res) => {
  try {
    const dir = path.join(ROOT_DIR, 'docs');
    const docs: Array<{ filename: string; title: string; content: string }> = [];
    const entries = (await fs.readdir(dir)).filter((f) => f.endsWith('.md')).sort();
    for (const filename of entries) {
      const content = await fs.readFile(path.join(dir, filename), 'utf-8');
      const firstHeading = content.split('\n').find((line) => line.startsWith('# '));
      docs.push({
        filename,
        title: firstHeading ? firstHeading.replace(/^#\s+/, '').trim() : filename,
        content,
      });
    }
    return res.json({ docs });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Erreur lecture docs' });
  }
});

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

async function startServer() {
  let closeVite: (() => Promise<void>) | null = null;

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vitePromise = createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    }).then((vite) => {
      closeVite = () => vite.close();
      return vite;
    });

    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`moteur-de-transit-WAL-Afrique-de-l-Ouest-Logistique running at http://${HOST}:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => {
      if (closeVite) {
        closeVite().finally(() => process.exit(0));
      } else {
        process.exit(0);
      }
    });
    setTimeout(() => process.exit(0), 2000).unref();
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
