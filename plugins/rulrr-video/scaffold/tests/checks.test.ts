import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {after, test} from 'node:test';

// The version, rules and bundle checks run as the scaffold runs them (node scripts/x.mjs), against
// copies of this project changed one way at a time, so each failure is the one we mean.

const root = join(import.meta.dirname, '..');
const scratch = mkdtempSync(join(tmpdir(), 'rulrr-video-checks-'));
after(() => rmSync(scratch, {recursive: true, force: true}));

const run = (script: string, ...args: string[]) => {
  const r = spawnSync(process.execPath, [join(root, 'scripts', script), ...args], {encoding: 'utf8'});
  return {code: r.status, out: `${r.stdout}${r.stderr}`};
};

let n = 0;
/** A copy of the project's package files, src and public (no node_modules, no build). */
const copy = (): string => {
  const dir = join(scratch, `p${n++}`);
  mkdirSync(dir);
  for (const f of ['package.json', 'package-lock.json']) cpSync(join(root, f), join(dir, f));
  cpSync(join(root, 'src'), join(dir, 'src'), {recursive: true});
  cpSync(join(root, 'public'), join(dir, 'public'), {recursive: true});
  return dir;
};
const editJson = (path: string, change: (j: any) => void) => {
  const j = JSON.parse(readFileSync(path, 'utf8'));
  change(j);
  writeFileSync(path, JSON.stringify(j, null, 2));
};

test('the version check passes on the scaffold as shipped', () => {
  const r = run('check-versions.mjs', copy());
  assert.equal(r.code, 0, r.out);
});

test('the version check fails on a range in package.json', () => {
  const dir = copy();
  editJson(join(dir, 'package.json'), (p) => (p.dependencies.remotion = '^4.0.537'));
  const r = run('check-versions.mjs', dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /dependencies\.remotion is "\^4\.0\.537"/);
});

test('the version check fails on another @remotion/* version', () => {
  const dir = copy();
  editJson(join(dir, 'package.json'), (p) => (p.dependencies['@remotion/player'] = '4.0.536'));
  const r = run('check-versions.mjs', dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /@remotion\/player is "4\.0\.536"/);
});

test('the version check fails when the lockfile resolves another version', () => {
  const dir = copy();
  editJson(join(dir, 'package-lock.json'), (l) => (l.packages['node_modules/remotion'].version = '4.0.538'));
  const r = run('check-versions.mjs', dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /resolves node_modules\/remotion to 4\.0\.538/);
});

test('the version check fails on an installed copy of another version', () => {
  const dir = copy();
  mkdirSync(join(dir, 'node_modules', '@remotion', 'cli'), {recursive: true});
  writeFileSync(join(dir, 'node_modules', '@remotion', 'cli', 'package.json'), JSON.stringify({name: '@remotion/cli', version: '4.0.540'}));
  const r = run('check-versions.mjs', dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /node_modules has @remotion\/cli@4\.0\.540/);
});

test('the version check fails without a lockfile, and without an install when one is required', () => {
  const dir = copy();
  rmSync(join(dir, 'package-lock.json'));
  const r = run('check-versions.mjs', dir, '--require-install');
  assert.equal(r.code, 1);
  assert.match(r.out, /package-lock\.json is missing/);
  assert.match(r.out, /node_modules is missing/);
});

test('the rules check passes on the scaffold as shipped', () => {
  const r = run('check-rules.mjs', copy());
  assert.equal(r.code, 0, r.out);
});

test('the rules check refuses network fetches and remote URLs in compositions', () => {
  const dir = copy();
  writeFileSync(join(dir, 'src', 'Bad.tsx'), "export const load = () => fetch('/data.json');\nexport const img = 'https://cdn.example.org/a.png';\n");
  const r = run('check-rules.mjs', dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /Bad\.tsx:1 calls fetch\(\)/);
  assert.match(r.out, /Bad\.tsx:2 has an http\(s\) URL/);
});

test('the rules check refuses unlicensed music but takes voice clips and listed tracks', () => {
  const dir = copy();
  mkdirSync(join(dir, 'public', 'music'));
  writeFileSync(join(dir, 'public', 'music', 'song.mp3'), 'x');
  writeFileSync(join(dir, 'public', 'voice', 'hook.mp3'), 'x');
  let r = run('check-rules.mjs', dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /public\/music\/song\.mp3 is not listed/);
  assert.doesNotMatch(r.out, /voice\/hook\.mp3/);
  writeFileSync(join(dir, 'public', 'LICENSES.txt'), '- music/song.mp3: Example library, licensed for paid ads\n', {flag: 'a'});
  r = run('check-rules.mjs', dir);
  assert.equal(r.code, 0, r.out);
});

// HM-3690: the Lobby's Kling clips are bundled from public/clips/; clips do not compress, so they are sized
const MB = 1024 * 1024;
test('the rules check takes Lobby clips in public/clips/ and refuses other video types, unlisted footage and oversized files', () => {
  const dir = copy();
  writeFileSync(join(dir, 'public', 'clips', 'hook.mp4'), Buffer.alloc(2 * MB));
  let r = run('check-rules.mjs', dir);
  assert.equal(r.code, 0, r.out);

  writeFileSync(join(dir, 'public', 'clips', 'raw.mov'), 'x');
  mkdirSync(join(dir, 'public', 'footage'));
  writeFileSync(join(dir, 'public', 'footage', 'stock.mp4'), 'x');
  writeFileSync(join(dir, 'public', 'clips', 'long.mp4'), Buffer.alloc(21 * MB));
  r = run('check-rules.mjs', dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /public\/clips\/raw\.mov is not an \.mp4/);
  assert.match(r.out, /public\/footage\/stock\.mp4 is not a Lobby clip/);
  assert.match(r.out, /public\/clips\/long\.mp4 is 21\.0 MB; a video file may be at most 20\.0 MB/);
  assert.doesNotMatch(r.out, /clips\/hook\.mp4/);

  rmSync(join(dir, 'public', 'clips', 'raw.mov'));
  rmSync(join(dir, 'public', 'clips', 'long.mp4'));
  writeFileSync(join(dir, 'public', 'LICENSES.txt'), '- footage/stock.mp4: Example library, licensed for paid ads\n', {flag: 'a'});
  r = run('check-rules.mjs', dir);
  assert.equal(r.code, 0, r.out);
});

test('the rules check refuses a public/ folder too big to zip under 50 MB', () => {
  const dir = copy();
  for (const n of [1, 2, 3]) writeFileSync(join(dir, 'public', 'clips', `c${n}.mp4`), Buffer.alloc(16 * MB));
  const r = run('check-rules.mjs', dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /public\/ is 4\d\.\d MB; keep it under 45\.0 MB/);
  assert.doesNotMatch(r.out, /a video file may be at most/);
});

test('the rules check refuses a font without its licence', () => {
  const dir = copy();
  rmSync(join(dir, 'public', 'fonts', 'poppins', 'OFL.txt'));
  const r = run('check-rules.mjs', dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /Poppins-Regular\.ttf has no OFL\.txt/);
});

test('the bundle check refuses what video_site_commit refuses', () => {
  const dir = join(scratch, 'build-bad');
  mkdirSync(dir);
  writeFileSync(join(dir, 'bundle.js'), 'console.log(1)');
  writeFileSync(join(dir, 'run.sh'), 'echo');
  symlinkSync('/etc/hosts', join(dir, 'hosts.txt'));
  const r = run('check-bundle.mjs', dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /index\.html is missing/);
  assert.match(r.out, /run\.sh has a file type the Lobby refuses/);
  assert.match(r.out, /hosts\.txt is a symlink/);
  assert.match(r.out, /carries Remotion 4\.0\.537/);
});

test('the bundle check passes a minimal good bundle', () => {
  const dir = join(scratch, 'build-good');
  mkdirSync(dir);
  writeFileSync(join(dir, 'index.html'), '<html></html>');
  writeFileSync(join(dir, 'bundle.js'), "const VERSION = '4.0.537';");
  const r = run('check-bundle.mjs', dir);
  assert.equal(r.code, 0, r.out);
});
