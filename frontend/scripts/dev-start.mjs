#!/usr/bin/env node
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function run(cmd, args, name) {
  const p = spawn(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  p.on('close', (code) => {
    if (code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  return p;
}

// Start the chapters watcher and the CRA dev server concurrently
const watcher = run('node', [path.join(__dirname, 'update-chapters.mjs'), '--watch'], 'chapters:watch');
const server = run('npm', ['run', 'start', '--silent'], 'react-scripts');

// When the dev server exits, stop the watcher too
server.on('exit', () => {
  try { watcher.kill(); } catch {}
});
