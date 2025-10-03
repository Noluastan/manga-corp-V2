#!/usr/bin/env node
// Scans public/chapters and writes per-series manifests plus a global chapters-data.json
// Usage: node scripts/update-chapters.mjs [--watch]

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_DIR = process.env.PUBLIC_DIR
	? path.resolve(process.env.PUBLIC_DIR)
	: path.resolve(__dirname, '../public');
const CHAPTERS_ROOT = process.env.CHAPTERS_DIR
	? path.resolve(process.env.CHAPTERS_DIR)
	: path.join(PUBLIC_DIR, 'chapters');
const GLOBAL_DATA_FILE = process.env.GLOBAL_DATA_FILE
	? path.resolve(process.env.GLOBAL_DATA_FILE)
	: path.join(PUBLIC_DIR, 'data', 'chapters-data.json');

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.avif', '.JPG', '.JPEG', '.PNG', '.WEBP', '.GIF', '.SVG', '.AVIF']);

const isImage = (file) => IMAGE_EXT.has(path.extname(file));

// Natural numeric sort by first number in filename (e.g., 2 < 10)
const naturalNum = (s) => {
	const m = String(s).match(/(\d+(?:\.\d+)?)/);
	return m ? Number(m[1]) : Number.NaN;
};
const sortPages = (a, b) => {
	const na = naturalNum(a);
	const nb = naturalNum(b);
	if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb;
	return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
};

const extractNumber = (s) => {
	if (!s) return 0;
	const m = String(s).match(/(\d{1,5})/);
	return m ? parseInt(m[1], 10) : 0;
};

async function ensureDir(p) {
	await fs.mkdir(p, { recursive: true });
}

async function listDirs(root) {
	try {
		const entries = await fs.readdir(root, { withFileTypes: true });
		return entries.filter(e => e.isDirectory()).map(e => e.name);
	} catch {
		return [];
	}
}

async function listFiles(root) {
	try {
		const entries = await fs.readdir(root, { withFileTypes: true });
		return entries.filter(e => e.isFile()).map(e => e.name);
	} catch {
		return [];
	}
}

async function statSafe(p) {
	try { return await fs.stat(p); } catch { return null; }
}

async function buildSeriesManifest(seriesSlug) {
	const seriesPath = path.join(CHAPTERS_ROOT, seriesSlug);
	const dirs = await listDirs(seriesPath);
	const chapters = [];
	for (const d of dirs) {
		if (d === 'chapters.json') continue; // just in case
		const chapterPath = path.join(seriesPath, d);
		const files = await listFiles(chapterPath);
		let imageFiles = files.filter(isImage);
		// If no images in chapter root, try common subfolders or single nested folder
		let prefix = '';
		if (imageFiles.length === 0) {
			const subdirs = await listDirs(chapterPath);
			const preferred = ['pages', 'chapter', 'images', 'img', 'scans'];
			let chosen = subdirs.find(name => preferred.includes(name.toLowerCase()));
			if (!chosen && subdirs.length === 1) chosen = subdirs[0];
			if (chosen) {
				const subFiles = await listFiles(path.join(chapterPath, chosen));
				const subImages = subFiles.filter(isImage);
				if (subImages.length > 0) {
					prefix = chosen + '/';
					imageFiles = subImages.map(f => prefix + f);
				}
			}
		}
		if (imageFiles.length === 0) continue;
		// Detect optional index file to define explicit order
			let ordered = [];
		const idxJson = await statSafe(path.join(chapterPath, 'index.json'));
		const idxTxt = await statSafe(path.join(chapterPath, 'index.txt'));
		if (idxJson && idxJson.isFile()) {
			try {
				const raw = await fs.readFile(path.join(chapterPath, 'index.json'), 'utf8');
				const idx = JSON.parse(raw);
				const arr = Array.isArray(idx) ? idx : (Array.isArray(idx.pages) ? idx.pages : (Array.isArray(idx.images) ? idx.images : []));
				if (Array.isArray(arr)) {
						ordered = arr
							.map(String)
							.map(s => s.replace(/^\.\/?/, ''))
							.map(s => (prefix && !s.startsWith(prefix) ? prefix + s : s))
							.filter(f => isImage(f));
				}
			} catch {}
		} else if (idxTxt && idxTxt.isFile()) {
			try {
				const raw = await fs.readFile(path.join(chapterPath, 'index.txt'), 'utf8');
					ordered = raw
						.split(/\r?\n/)
						.map(l => l.trim())
						.filter(Boolean)
						.map(s => (prefix && !s.startsWith(prefix) ? prefix + s : s))
						.filter(f => isImage(f));
			} catch {}
		}
				// If still no explicit order, use discovered image files sorted naturally
			if (ordered.length === 0) ordered = imageFiles.slice().sort(sortPages);

				// Ensure index.json exists with the images list (do not overwrite existing)
				if (!idxJson) {
					try {
						// Prefer writing basenames when all files reside in the same chosen prefix
						const imagesList = ordered.map(f => prefix ? path.posix.basename(f) : f);
						const out = { images: imagesList };
						await fs.writeFile(path.join(chapterPath, 'index.json'), JSON.stringify(out, null, 2), 'utf8');
						console.log(`[chapters] Wrote ${seriesSlug}/${d}/index.json (${imagesList.length} images)`);
					} catch (e) {
						console.warn(`[chapters] Could not write index.json for ${seriesSlug}/${d}:`, e?.message || e);
					}
				}

			const number = extractNumber(d);
		// best-effort date = newest image mtime
		let newest = 0;
			const scanSet = ordered.length > 0 ? ordered : imageFiles;
		for (const f of scanSet) {
				const st = await statSafe(path.join(chapterPath, f));
			if (st && st.mtimeMs > newest) newest = st.mtimeMs;
		}
		chapters.push({
			route: d,
			number,
			title: d,
				pages: ordered.length,
			date: newest ? new Date(newest).toISOString() : undefined,
				files: ordered,
		});
	}
	// sort asc by number (UI will reverse if needed)
	chapters.sort((a,b) => (a.number||0) - (b.number||0));
	return { chapters };
}

async function writeIfChanged(filePath, content) {
	const pretty = JSON.stringify(content, null, 2);
	let current = null;
	try { current = await fs.readFile(filePath, 'utf8'); } catch {}
	if (current === pretty) return false;
	await ensureDir(path.dirname(filePath));
	await fs.writeFile(filePath, pretty, 'utf8');
	return true;
}

async function scanAndWrite() {
	// Series = directories under CHAPTERS_ROOT
	const series = await listDirs(CHAPTERS_ROOT);
	const globalData = {};

	for (const slug of series) {
		const manifest = await buildSeriesManifest(slug);
		const changed = await writeIfChanged(path.join(CHAPTERS_ROOT, slug, 'chapters.json'), manifest);
		if (changed) console.log(`[chapters] Updated ${slug}/chapters.json (${manifest.chapters.length} chapters)`);

		// Also update global mapping for compatibility
			globalData[slug] = manifest.chapters.map(ch => ({
			number: ch.number,
			title: ch.title,
			folder: ch.route,
			pages: ch.pages,
				date: ch.date,
				files: ch.files,
		}));
	}

	const globalChanged = await writeIfChanged(GLOBAL_DATA_FILE, globalData);
	if (globalChanged) console.log(`[chapters] Updated data/chapters-data.json (${Object.keys(globalData).length} series)`);
}

async function main() {
	const watch = process.argv.includes('--watch');
	await ensureDir(CHAPTERS_ROOT);
	await ensureDir(path.dirname(GLOBAL_DATA_FILE));
	console.log(`[chapters] Scanning once...`);
	await scanAndWrite();
	if (watch) {
		console.log(`[chapters] Watching ${CHAPTERS_ROOT} every 10s for changes...`);
		setInterval(() => {
			scanAndWrite().catch(err => console.error('[chapters] Scan error', err));
		}, 10000);
	}
}

main().catch(err => {
	console.error(err);
	process.exit(1);
});

