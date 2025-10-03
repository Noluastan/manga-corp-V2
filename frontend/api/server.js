// Admin API: login with env-configured credentials, upload chapter images into frontend/public/chapters,
// and trigger the existing update-chapters.mjs indexer.
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';
import fsSync from 'fs';
import { spawn } from 'child_process';
const ENV_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '.env');
const envResult = dotenv.config({ path: ENV_PATH, override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Resolve runtime paths; allow overriding for production deployments
const FRONT_PUBLIC = process.env.PUBLIC_DIR
  ? path.resolve(process.env.PUBLIC_DIR)
  : path.resolve(__dirname, '..', 'public');
const CHAPTERS_ROOT = process.env.CHAPTERS_DIR
  ? path.resolve(process.env.CHAPTERS_DIR)
  : path.join(FRONT_PUBLIC, 'chapters');
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(FRONT_PUBLIC, 'data');
const FLAGS_PATH = path.join(DATA_DIR, 'chapters-flags.json');
// Prefer values parsed from .env file explicitly
const parsed = envResult && envResult.parsed ? envResult.parsed : {};
// Manual .env read for guaranteed precedence over process.env
let fileVars = {};
try {
  const raw = fsSync.readFileSync(ENV_PATH, 'utf8');
  raw.split(/\r?\n/).forEach((line) => {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) fileVars[m[1]] = m[2];
  });
} catch {}

const JWT_SECRET = (fileVars.JWT_SECRET ?? parsed.JWT_SECRET ?? process.env.JWT_SECRET ?? 'dev-secret-change-me').trim();
const ADMIN_USER = (fileVars.ADMIN_USER ?? parsed.ADMIN_USER ?? process.env.ADMIN_USER ?? 'admin').trim();
const ADMIN_PASS = (fileVars.ADMIN_PASS ?? parsed.ADMIN_PASS ?? process.env.ADMIN_PASS ?? 'admin').trim();

const app = express();
const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];
const corsOptions = {
  // Dev mode: allow all origins to avoid CORS issues locally
  origin: (_origin, callback) => callback(null, true),
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '10mb' }));

// Ensure flags file exists
async function ensureFlagsFile() {
  try { await fs.mkdir(DATA_DIR, { recursive: true }); } catch {}
  try { await fs.access(FLAGS_PATH); }
  catch { await fs.writeFile(FLAGS_PATH, JSON.stringify({}, null, 2), 'utf8'); }
}

function signToken() {
  return jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '8h' });
}

function requireAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try { jwt.verify(token, JWT_SECRET); return next(); } catch { return res.status(401).json({ error: 'Invalid token' }); }
}

// Multer: save original filenames inside the chosen chapter folder
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    try {
      const { seriesSlug, chapterFolder } = req.body;
      if (!seriesSlug || !chapterFolder) return cb(new Error('seriesSlug/chapterFolder required'));
      const dest = path.join(CHAPTERS_ROOT, seriesSlug, chapterFolder);
      await fs.mkdir(dest, { recursive: true });
      cb(null, dest);
    } catch (e) { cb(e); }
  },
  filename: (req, file, cb) => cb(null, file.originalname),
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /\.(jpe?g|png|webp|gif|avif)$/i.test(file.originalname);
    cb(ok ? null : new Error('Unsupported file type'), ok);
  },
});

// Auth endpoint
app.post('/api/auth/login', (req, res) => {
  const username = String((req.body || {}).username || '').trim();
  const password = String((req.body || {}).password || '').trim();
  if (username === ADMIN_USER && password === ADMIN_PASS) return res.json({ token: signToken() });
  return res.status(401).json({ error: 'Bad credentials' });
});

// Health check
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// List series (directory names under public/chapters)
app.get('/api/series', requireAdmin, async (req, res) => {
  try {
    await fs.mkdir(CHAPTERS_ROOT, { recursive: true });
    const entries = await fs.readdir(CHAPTERS_ROOT, { withFileTypes: true });
    const series = entries.filter(e => e.isDirectory()).map(e => e.name).sort();
    res.json({ series });
  } catch (e) {
    res.status(500).json({ error: e?.message || String(e) });
  }
});

// Flags: get current map (no auth required for reading via API, but frontend will typically fetch static JSON directly)
app.get('/api/chapters/flags', async (_req, res) => {
  try {
    await ensureFlagsFile();
    const raw = await fs.readFile(FLAGS_PATH, 'utf8');
    const json = JSON.parse(raw || '{}');
    res.json(json);
  } catch (e) {
    res.status(500).json({ error: e?.message || String(e) });
  }
});

// Flags: update a chapter disabled state
app.post('/api/chapters/flags', requireAdmin, async (req, res) => {
  try {
    const seriesSlug = String(req.body?.seriesSlug || req.body?.series || '').trim();
    const folder = String(req.body?.chapterFolder || req.body?.folder || req.body?.route || '').trim();
    const disabled = !!req.body?.disabled;
    if (!seriesSlug || !folder) {
      console.warn('Flags update rejected: missing fields', { seriesSlug, folder });
      return res.status(400).json({ error: 'seriesSlug and chapterFolder required' });
    }
    console.log('Flags update request:', { seriesSlug, folder, disabled });
    await ensureFlagsFile();
    const raw = await fs.readFile(FLAGS_PATH, 'utf8');
    const data = (raw ? JSON.parse(raw) : {}) || {};
    if (!data[seriesSlug]) data[seriesSlug] = {};
    data[seriesSlug][folder] = disabled;
    try {
      await fs.writeFile(FLAGS_PATH, JSON.stringify(data, null, 2), 'utf8');
    } catch (e) {
      console.error('Failed to write flags file:', { FLAGS_PATH, error: e?.message });
      return res.status(500).json({ error: `Failed to write flags file: ${e?.message || e}` });
    }
    res.json({ ok: true, seriesSlug, folder, disabled });
  } catch (e) {
    console.error('Flags update error:', e);
    res.status(500).json({ error: e?.message || String(e) });
  }
});

// Upload chapter images and write an index.json if missing, then run the indexer
app.post('/api/chapters/upload', requireAdmin, upload.array('files', 500), async (req, res) => {
  const { seriesSlug, chapterFolder } = req.body;
  const uploaded = (req.files || []).map(f => f.filename);
  if (!uploaded.length) return res.status(400).json({ error: 'No files uploaded' });
  const chapDir = path.join(CHAPTERS_ROOT, seriesSlug, chapterFolder);
  const indexPath = path.join(chapDir, 'index.json');

  try {
    // Create index.json if absent
    try { await fs.access(indexPath); }
    catch {
      const images = uploaded.sort((a, b) => {
        const na = (a.match(/(\d+(?:\.\d+)?)/) || [])[1];
        const nb = (b.match(/(\d+(?:\.\d+)?)/) || [])[1];
        if (na && nb && +na !== +nb) return +na - +nb;
        return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
      });
      await fs.writeFile(indexPath, JSON.stringify({ images }, null, 2), 'utf8');
    }

    // Reindex series + global
    const script = path.join(__dirname, '..', 'scripts', 'update-chapters.mjs');
    const updater = spawn(process.execPath, [script], { stdio: 'inherit' });
    updater.on('close', (code) => {
      if (code === 0) return res.json({ ok: true, uploaded: uploaded.length });
      return res.status(500).json({ error: 'Indexer failed', code });
    });
  } catch (e) {
    res.status(500).json({ error: e?.message || String(e) });
  }
});

const PORT = process.env.PORT || 4000;
const HOST = '0.0.0.0';
app.use((req, _res, next) => { try { console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`); } catch {} finally { next(); } });
app.listen(PORT, HOST, () => {
  console.log(`Admin API running on http://localhost:${PORT}`);
  console.log(`Chapters root: ${CHAPTERS_ROOT}`);
  console.log(`Loaded .env from: ${ENV_PATH} ${envResult.error ? `(error: ${envResult.error?.message})` : ''}`);
  // DEBUG: show sources for ADMIN_USER to ensure correct precedence
  try {
    console.log('DEBUG auth sources:', {
      fileVarsUser: fileVars?.ADMIN_USER,
      parsedUser: parsed?.ADMIN_USER,
      envUser: process.env.ADMIN_USER,
    });
  } catch {}
  console.log(`Auth configured for user='${ADMIN_USER}' (password length: ${ADMIN_PASS.length})`);
});
