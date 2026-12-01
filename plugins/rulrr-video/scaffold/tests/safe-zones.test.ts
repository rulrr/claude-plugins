import assert from 'node:assert/strict';
import {test} from 'node:test';
import {FORMATS, FORMAT_IDS, compositionId, insideSafe, safeRect} from '../src/lib/safe-zones';

test('9:16 keeps the top 14%, bottom 35% and 6% each side clear', () => {
  assert.deepEqual(safeRect('9:16'), {top: 269, left: 65, width: 950, height: 979});
});

test('4:5 and 1:1 keep a 6% margin', () => {
  assert.deepEqual(safeRect('4:5'), {top: 81, left: 65, width: 950, height: 1188});
  assert.deepEqual(safeRect('1:1'), {top: 65, left: 65, width: 950, height: 950});
});

test('every safe area sits inside its frame', () => {
  for (const f of FORMAT_IDS) {
    const r = safeRect(f);
    assert.ok(r.top > 0 && r.left > 0);
    assert.ok(r.left + r.width < FORMATS[f].width && r.top + r.height < FORMATS[f].height);
    assert.ok(insideSafe(f, r));
  }
});

test('a call to action over the Reels caption area is outside the safe zone', () => {
  assert.equal(insideSafe('9:16', {top: 1500, left: 100, width: 600, height: 120}), false);
  assert.equal(insideSafe('9:16', {top: 900, left: 100, width: 600, height: 120}), true);
});

test('composition ids', () => {
  assert.equal(compositionId('9:16'), 'Video-9x16');
  assert.equal(compositionId('4:5'), 'Video-4x5');
});
