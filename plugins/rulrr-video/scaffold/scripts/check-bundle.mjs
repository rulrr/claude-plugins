#!/usr/bin/env node
// Bundle check (HM-3626). Runs after every bundle (npm "postbundle"), before you zip and upload.
//
// Mirrors what video_site_commit refuses, so a bundle that passes here is not turned away by the
// Lobby for its shape: index.html at the top, no symlinks, at most MAX_FILES files and
// MAX_UNPACKED_BYTES unpacked, only allowed file types, and built with Remotion 4.0.537.
// The zip itself must stay under 50 MB; the skill checks that after zipping.
//
// Usage: node scripts/check-bundle.mjs [buildDir]

import {existsSync, lstatSync, readdirSync, readFileSync} from 'node:fs';
import {extname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {REMOTION} from './check-versions.mjs';

export const MAX_FILES = 2000;
export const MAX_UNPACKED_BYTES = 150 * 1024 * 1024;
export const MAX_ZIP_BYTES = 50 * 1024 * 1024;
export const ALLOWED = new Set([
  // pages, code and data
  '.html', '.js', '.mjs', '.css', '.json', '.map', '.txt',
  // images
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg', '.ico',
  // fonts
  '.ttf', '.otf', '.woff', '.woff2',
  // audio
  '.mp3', '.wav', '.m4a', '.aac', '.ogg', '.oga', '.opus', '.flac', '.weba',
  // video
  '.mp4', '.webm', '.mov', '.m4v',
]);

export function checkBundle(buildDir) {
  if (!existsSync(buildDir)) return [`${buildDir} is missing; run npm run bundle first`];
  const problems = [];
  const files = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, {withFileTypes: true})) {
      const path = join(dir, e.name);
      if (e.isSymbolicLink()) problems.push(`${relative(buildDir, path)} is a symlink`);
      else if (e.isDirectory()) walk(path);
      else files.push(path);
    }
  };
  walk(buildDir);

  if (!existsSync(join(buildDir, 'index.html'))) problems.push('index.html is missing at the top of the bundle');
  if (files.length > MAX_FILES) problems.push(`${files.length} files; the Lobby takes at most ${MAX_FILES}`);
  const bytes = files.reduce((n, f) => n + lstatSync(f).size, 0);
  if (bytes > MAX_UNPACKED_BYTES) {
    problems.push(`${(bytes / 1048576).toFixed(1)} MB unpacked; the Lobby takes at most ${MAX_UNPACKED_BYTES / 1048576} MB`);
  }
  for (const f of files) {
    const ext = extname(f).toLowerCase();
    if (!ALLOWED.has(ext)) problems.push(`${relative(buildDir, f)} has a file type the Lobby refuses (${ext || 'none'})`);
  }
  const js = files.filter((f) => f.endsWith('.js'));
  if (!js.length) problems.push('the bundle has no JavaScript');
  else if (!js.some((f) => readFileSync(f, 'utf8').includes(REMOTION))) {
    problems.push(`no script in the bundle carries Remotion ${REMOTION}; rebuild after npm ci`);
  }
  return problems;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const dir = resolve(process.argv[2] ?? 'build');
  const problems = checkBundle(dir);
  if (problems.length) {
    console.error('Bundle check failed (video_site_commit would refuse this bundle):');
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log('Bundle check passed: zip the contents of build/ (not the folder itself) and upload it.');
}
