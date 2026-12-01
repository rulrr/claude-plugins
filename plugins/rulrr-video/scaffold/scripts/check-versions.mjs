#!/usr/bin/env node
// Remotion version check (HM-3626). Runs before every bundle (npm "prebundle").
//
// The Lobby renders a teammate's bundle on a Remotion Lambda function built for exactly one
// Remotion version, and video_site_commit refuses any bundle made with another. So remotion and
// every @remotion/* package must be pinned to exactly REMOTION in package.json, resolved to it in
// package-lock.json, and installed at it in node_modules. A range (^4.0.537), a newer patch or a
// stray second copy fails here, before any time is spent on a bundle the Lobby would refuse.
//
// Usage: node scripts/check-versions.mjs [projectDir] [--require-install]
// Exit 0 when everything agrees, 1 with one line per problem otherwise.

import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const REMOTION = '4.0.537';

const isRemotion = (name) => name === 'remotion' || name.startsWith('@remotion/');
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** Every problem found in the project at `root`, as plain sentences. Empty means it passes. */
export function checkVersions(root, {requireInstall = false} = {}) {
  const problems = [];
  const pkgPath = join(root, 'package.json');
  if (!existsSync(pkgPath)) return [`${pkgPath} is missing`];
  const pkg = readJson(pkgPath);

  const sections = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];
  const declared = [];
  for (const section of sections) {
    for (const [name, spec] of Object.entries(pkg[section] ?? {})) {
      if (!isRemotion(name)) continue;
      declared.push(name);
      if (spec !== REMOTION) problems.push(`package.json ${section}.${name} is "${spec}"; pin it to exactly "${REMOTION}"`);
    }
  }
  if (!declared.includes('remotion')) problems.push('package.json does not depend on remotion');

  const lockPath = join(root, 'package-lock.json');
  if (!existsSync(lockPath)) {
    problems.push('package-lock.json is missing; keep the lockfile that came with the scaffold');
  } else {
    const lock = readJson(lockPath);
    const rootEntry = lock.packages?.[''] ?? {};
    for (const section of sections) {
      for (const [name, spec] of Object.entries(rootEntry[section] ?? {})) {
        if (isRemotion(name) && spec !== REMOTION) {
          problems.push(`package-lock.json root ${section}.${name} is "${spec}"; run npm install after pinning package.json`);
        }
      }
    }
    const resolved = new Set();
    for (const [path, entry] of Object.entries(lock.packages ?? {})) {
      if (!path.includes('node_modules/')) continue;
      const name = path.split('node_modules/').pop() ?? '';
      if (!isRemotion(name)) continue;
      resolved.add(name);
      if (entry.version !== REMOTION) problems.push(`package-lock.json resolves ${path} to ${entry.version}, not ${REMOTION}`);
    }
    for (const name of declared) {
      if (!resolved.has(name)) problems.push(`package-lock.json does not list ${name}; run npm install`);
    }
  }

  const modules = join(root, 'node_modules');
  if (!existsSync(modules)) {
    if (requireInstall) problems.push('node_modules is missing; run npm ci first');
  } else {
    const dirs = [join(modules, 'remotion')];
    const scope = join(modules, '@remotion');
    if (existsSync(scope)) for (const d of readdirSync(scope)) dirs.push(join(scope, d));
    for (const dir of dirs) {
      const p = join(dir, 'package.json');
      if (!existsSync(p)) continue;
      const {name, version} = readJson(p);
      if (version !== REMOTION) problems.push(`node_modules has ${name}@${version}, not ${REMOTION}; run npm ci`);
    }
  }
  return problems;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const dir = args.find((a) => !a.startsWith('--'));
  const root = resolve(dir ?? join(dirname(fileURLToPath(import.meta.url)), '..'));
  const problems = checkVersions(root, {requireInstall: args.includes('--require-install')});
  if (problems.length) {
    console.error(`Remotion version check failed (the Lobby renders only ${REMOTION}):`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  console.log(`Remotion version check passed: every remotion package is ${REMOTION}.`);
}
