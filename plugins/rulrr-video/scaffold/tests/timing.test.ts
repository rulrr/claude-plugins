import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DEFAULT_MIN_FRAMES, FPS, LEAD_FRAMES, PAD_MS, maxFrames, msToFrames, sceneFrames, timeline} from '../src/lib/timing';

test('a scene lasts its lead, the speech and the pad, rounded up to whole frames', () => {
  // 2980 ms speech + 600 ms pad = 3580 ms = 107.4 frames, rounded up to 108, plus the lead
  assert.equal(sceneFrames({id: 'hook', speechEndMs: 2980}), 108 + LEAD_FRAMES);
  assert.equal(msToFrames(1000), FPS);
  assert.equal(PAD_MS, 600);
});

test('the animation minimum wins when the voice is short', () => {
  assert.equal(sceneFrames({id: 'a', speechEndMs: 200}), DEFAULT_MIN_FRAMES);
  assert.equal(sceneFrames({id: 'a', speechEndMs: 200, minFrames: 120}), 120);
});

test('a slower voice never cuts a scene short', () => {
  const fast = sceneFrames({id: 'a', speechEndMs: 3000, minFrames: 90});
  const slow = sceneFrames({id: 'a', speechEndMs: 4500, minFrames: 90});
  assert.ok(slow > fast);
  assert.ok(slow >= msToFrames(4500) + LEAD_FRAMES);
});

test('hold time extends the last scene', () => {
  assert.equal(sceneFrames({id: 'cta', speechEndMs: 2400, holdMs: 1100}) - sceneFrames({id: 'cta', speechEndMs: 2400}), 33);
});

test('scenes are placed back to back and the total is their sum', () => {
  const t = timeline([
    {id: 'a', speechEndMs: 1000},
    {id: 'b', speechEndMs: 2000},
  ]);
  assert.equal(t.scenes[0]?.from, 0);
  assert.equal(t.scenes[1]?.from, t.scenes[0]?.durationInFrames);
  assert.equal(t.total, (t.scenes[0]?.durationInFrames ?? 0) + (t.scenes[1]?.durationInFrames ?? 0));
});

test('a missing speech end is refused, not guessed', () => {
  assert.throws(() => sceneFrames({id: 'x', speechEndMs: Number.NaN}), /voice_generate/);
});

test('the Lobby limit is 90 seconds', () => {
  assert.equal(maxFrames(30), 2700);
});
