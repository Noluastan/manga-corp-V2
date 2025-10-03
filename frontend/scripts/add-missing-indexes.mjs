#!/usr/bin/env node
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_DIR = path.resolve(__dirname, '../public');
const CHAPTERS_ROOT = path.join(PUBLIC_DIR, 'chapters');

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.avif', '.JPG', '.JPEG', '.PNG', '.WEBP', '.GIF', '.SVG', '.AVIF']);

async function pathExists(p) {
  try { await fs.stat(p); return true; } catch { return false; }
}
async function listDirs(root) {
  try {
    const entries = await fs.readdir(root, { withFileTypes: true });
    return entries.filter(e => e.isDirectory()).map(e => e.name);
  } catch { return []; }
}
async function listFiles(root) {
  try {
    const entries = await fs.readdir(root, { withFileTypes: true });
    return entries.filter(e => e.isFile()).map(e => e.name);
  } catch { return []; }
}
const isImage = (file) => IMAGE_EXT.has(path.extname(file));

function naturalNum(s) {
  const m = String(s).match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : Number.NaN;
}
function sortPages(a, b) {
  const na = naturalNum(a);
  const nb = naturalNum(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}

async function createIndexIfMissing(series, chapterFolder) {
  const chapterPath = path.join(CHAPTERS_ROOT, series, chapterFolder);
  const idxFile = path.join(chapterPath, 'index.json');
  if (await pathExists(idxFile)) return false; // only if missing

  // Find images in chapter root
  let files = await listFiles(chapterPath);
  let images = files.filter(isImage);

  // If none, try common subfolders or single subfolder
  if (images.length === 0) {
    const subdirs = await listDirs(chapterPath);
    const preferred = ['pages', 'chapter', 'images', 'img', 'scans'];
    let chosen = subdirs.find(n => preferred.includes(n.toLowerCase()));
    if (!chosen && subdirs.length === 1) chosen = subdirs[0];
    if (chosen) {
      const subFiles = await listFiles(path.join(chapterPath, chosen));
      const subImages = subFiles.filter(isImage);
      if (subImages.length > 0) {
        // Even if images are in subfolder, write only basenames, update-chapters will prefix later
        images = subImages;
      }
    }
  }

  if (images.length === 0) return false;

  const ordered = images.slice().sort(sortPages);
  const payload = { images: ordered.map(n => path.posix.basename(n)) };
  await fs.writeFile(idxFile, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`[index] Created ${series}/${chapterFolder}/index.json (${ordered.length} images)`);
  return true;
}

async function main() {
  if (!(await pathExists(CHAPTERS_ROOT))) {
    console.error(`Not found: ${CHAPTERS_ROOT}`);
    process.exit(1);
  }
  const seriesList = await listDirs(CHAPTERS_ROOT);
  let created = 0;
  for (const series of seriesList) {
    const chapters = await listDirs(path.join(CHAPTERS_ROOT, series));
    for (const ch of chapters) {
      const ok = await createIndexIfMissing(series, ch);
      if (ok) created++;
    }
  }
  if (created === 0) console.log('[index] No missing index.json found.');
}

main().catch(err => { console.error(err); process.exit(1); });
