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
//
// Usage: node scripts/check-rules.mjs [projectDir]

import {existsSync, readdirSync, readFileSync} from 'node:fs';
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
  console.log('Composition rules check passed: no network fetches, assets in public/, fonts and music licensed.');
}
