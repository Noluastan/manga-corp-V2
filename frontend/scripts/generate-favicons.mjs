// Generate favicon assets from a source image (square, preferably 512x512 or 1024x1024)
// Usage: node scripts/generate-favicons.mjs <source-image-path>
import fs from 'fs';
import path from 'path';
import Jimp from 'jimp';
import toIco from 'to-ico';

const [, , srcArg] = process.argv;
if (!srcArg) {
  console.error('Usage: node scripts/generate-favicons.mjs <source-image-path>');
  process.exit(1);
}

const root = path.resolve(process.cwd());
const publicDir = path.join(root, 'public');
const srcPath = path.resolve(srcArg);

async function ensureDir(p) {
  await fs.promises.mkdir(p, { recursive: true });
}

async function generate() {
  try {
    await fs.promises.access(srcPath, fs.constants.R_OK);
  } catch (e) {
    console.error('Source image not found or not readable:', srcPath);
    process.exit(1);
  }

  await ensureDir(publicDir);

  const targets = [
    { file: 'favicon-16x16.png', size: 16 },
    { file: 'favicon-32x32.png', size: 32 },
    { file: 'apple-touch-icon.png', size: 180 },
    { file: 'android-chrome-192x192.png', size: 192 },
    { file: 'android-chrome-512x512.png', size: 512 },
  ];

  // Load source once
  const data = await fs.promises.readFile(srcPath);
  if (!data || data.length === 0) {
    console.error('Failed to read source image bytes:', srcPath);
    process.exit(1);
  }
  console.log('Loaded source image:', path.relative(root, srcPath), `${data.length} bytes`);
  let base; // Jimp image when possible
  let sharp; // fallback module
  let useSharp = false;
  try {
    base = await Jimp.read(data);
  } catch (err) {
    console.warn('Jimp could not parse the image, attempting sharp fallback...');
    try {
      // dynamic import so the script still works without sharp installed
      ({ default: sharp } = await import('sharp'));
      useSharp = true;
    } catch (e) {
      console.error('Neither Jimp nor sharp could parse the image. If the file is WEBP/CMYK JPEG, install sharp: npm i -D sharp');
      console.error('Jimp error:', err);
      console.error('Sharp import error:', e);
      process.exit(1);
    }
  }

  // Generate PNGs
  for (const t of targets) {
    const outPath = path.join(publicDir, t.file);
    if (!useSharp) {
      const clone = base.clone();
      clone.cover(t.size, t.size); // crop/cover to exact square
      await clone.quality(100).deflateLevel(9).writeAsync(outPath);
    } else {
      await sharp(data)
        .resize(t.size, t.size, { fit: 'cover' })
        .png({ compressionLevel: 9 })
        .toFile(outPath);
    }
    console.log('Wrote', path.relative(root, outPath));
  }

  // Generate ICO (contains 16, 32, 48 sizes)
  const icoBuffers = await Promise.all(
    [16, 32, 48].map(async (s) => {
      if (!useSharp) {
        const c = base.clone();
        c.cover(s, s);
        return await c.getBufferAsync(Jimp.MIME_PNG);
      } else {
        return await sharp(data).resize(s, s, { fit: 'cover' }).png().toBuffer();
      }
    })
  );
  const ico = await toIco(icoBuffers);
  const icoPath = path.join(publicDir, 'favicon.ico');
  await fs.promises.writeFile(icoPath, ico);
  console.log('Wrote', path.relative(root, icoPath));

  console.log('Done. Update public/index.html and public/manifest.json already wired. Hard-refresh the browser to see the new icon.');
}

generate().catch((err) => {
  console.error(err);
  process.exit(1);
});
