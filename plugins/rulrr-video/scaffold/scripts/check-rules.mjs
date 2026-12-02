#!/usr/bin/env node
// Composition rules check (HM-3626). Runs before every bundle (npm "prebundle").
//
// The Lobby renders teammates' bundles on a lane with no internet, and every video becomes an ad,
// so the project must carry everything it uses and the right to use it:
//   1. No network fetches in compositions: no fetch(), XMLHttpRequest, WebSocket, EventSource or
//      import() of a URL, no http(s):// URL anywhere in src/, no @remotion/google-fonts.
//   2. Assets live in public/ and are loaded with staticFile().
//   3. Every font file sits beside its licence (OFL.txt or LICENSE*) in its own folder.
//   4. No unlicensed music: every audio file in public/ outside public/voice/ (the Lobby's voice
//      clips) is named in public/LICENSES.txt with where it came from and its licence.
//   5. Video (HM-3690) is .mp4 only: the Lobby's clips in public/clips/, anything else named in
//      public/LICENSES.txt like music. Each file at most MAX_VIDEO_BYTES and all of public/ at
//      most MAX_PUBLIC_BYTES, because clips do not compress and the bundle must zip under 50 MB.
//
// Usage: node scripts/check-rules.mjs [projectDir]

import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {basename, dirname, extname, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const NETWORK = [
  [/\bfetch\s*\(/, 'calls fetch()'],
  [/\bXMLHttpRequest\b/, 'uses XMLHttpRequest'],
  [/\bnew\s+WebSocket\b/, 'opens a WebSocket'],
  [/\bnew\s+EventSource\b/, 'opens an EventSource'],
  [/\bimport\s*\(\s*['"`]https?:/, 'imports code from a URL'],
  [/https?:\/\//, 'has an http(s) URL (put the file in public/ and use staticFile())'],
  [/@remotion\/google-fonts/, 'loads Google Fonts over the network (bundle the font in public/fonts/)'],
];
const SOURCE = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.css', '.json']);
const FONT = new Set(['.ttf', '.otf', '.woff', '.woff2']);
const AUDIO = new Set(['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.oga', '.flac', '.opus', '.weba']);
const VIDEO = new Set(['.mp4', '.webm', '.mov', '.m4v', '.mkv', '.avi']);
export const MAX_VIDEO_BYTES = 20 * 1024 * 1024;
export const MAX_PUBLIC_BYTES = 45 * 1024 * 1024;
const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;

const walk = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, {withFileTypes: true}).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
    : [];

export function checkRules(root) {
  const problems = [];
  const src = join(root, 'src');
  if (!existsSync(src)) return ['src/ is missing'];

  for (const file of walk(src)) {
    if (!SOURCE.has(extname(file))) continue;
    const lines = readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, i) => {
      for (const [re, what] of NETWORK) {
        if (re.test(line)) problems.push(`${relative(root, file)}:${i + 1} ${what}`);
      }
    });
  }

  const pkgPath = join(root, 'package.json');
  if (existsSync(pkgPath)) {
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    if (pkg.dependencies?.['@remotion/google-fonts'] || pkg.devDependencies?.['@remotion/google-fonts']) {
      problems.push('package.json depends on @remotion/google-fonts; bundle fonts in public/fonts/ instead');
    }
  }

  const pub = join(root, 'public');
  const files = walk(pub);
  for (const file of files.filter((f) => FONT.has(extname(f).toLowerCase()))) {
    const siblings = readdirSync(dirname(file));
    if (!siblings.some((n) => /^(OFL|LICEN[CS]E)/i.test(n))) {
      problems.push(`${relative(root, file)} has no OFL.txt or LICENSE file beside it`);
    }
  }

  const licencesPath = join(pub, 'LICENSES.txt');
  const licences = existsSync(licencesPath) ? readFileSync(licencesPath, 'utf8') : '';
  for (const file of files.filter((f) => AUDIO.has(extname(f).toLowerCase()))) {
    const rel = relative(pub, file).split(sep).join('/');
    if (rel.startsWith('voice/')) continue;
    if (!licences.includes(rel)) {
      problems.push(`public/${rel} is not listed in public/LICENSES.txt; only music licensed for ads may ship`);
    }
  }

  for (const file of files.filter((f) => VIDEO.has(extname(f).toLowerCase()))) {
    const rel = relative(pub, file).split(sep).join('/');
    const size = statSync(file).size;
    if (extname(file).toLowerCase() !== '.mp4') {
      problems.push(`public/${rel} is not an .mp4; the Lobby's clips are .mp4 (convert it, or leave it out)`);
      continue;
    }
    if (size > MAX_VIDEO_BYTES) problems.push(`public/${rel} is ${mb(size)}; a video file may be at most ${mb(MAX_VIDEO_BYTES)}`);
    if (!rel.startsWith('clips/') && !licences.includes(rel)) {
      problems.push(`public/${rel} is not a Lobby clip in public/clips/ and is not listed in public/LICENSES.txt; only footage licensed for ads may ship`);
    }
  }
  const total = files.reduce((n, f) => n + statSync(f).size, 0);
  if (total > MAX_PUBLIC_BYTES) problems.push(`public/ is ${mb(total)}; keep it under ${mb(MAX_PUBLIC_BYTES)} so the bundle zips under 50 MB (use fewer or shorter clips)`);
  return problems;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const dir = process.argv.slice(2).find((a) => !a.startsWith('--'));
  const root = resolve(dir ?? join(dirname(fileURLToPath(import.meta.url)), '..'));
  const problems = checkRules(root);
  if (problems.length) {
    console.error(`Composition rules check failed in ${basename(root)}:`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log('Composition rules check passed: no network fetches, assets in public/, fonts, music and footage licensed, clips within size.');
}
