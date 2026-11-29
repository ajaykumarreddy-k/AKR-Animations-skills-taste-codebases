import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const SIBLING_NM = path.resolve(ROOT, '..', '3d-view-any-site', 'node_modules');

function findPkg(relPath) {
  const local = path.join(ROOT, 'node_modules', relPath);
  if (fs.existsSync(local)) return local;
  const sibling = path.join(SIBLING_NM, relPath);
  if (fs.existsSync(sibling)) return sibling;
  throw new Error(`Could not find dependency: ${relPath}. Run "npm install" or "bun install" in ${ROOT}.`);
}

export async function loadPlaywright() {
  const modPath = findPkg('playwright/index.mjs');
  return import(pathToFileURL(modPath).href);
}

export async function loadFfmpegPath() {
  const modPath = findPkg('ffmpeg-static/index.js');
  const mod = await import(pathToFileURL(modPath).href);
  return mod.default;
}

export function getChromeExecutable() {
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ];
  return candidates.find((p) => fs.existsSync(p));
}
