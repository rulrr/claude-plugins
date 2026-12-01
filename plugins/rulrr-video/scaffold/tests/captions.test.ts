import assert from 'node:assert/strict';
import {test} from 'node:test';
import {captionCues, cueAt, wrapLines} from '../src/lib/captions';

test('lines break at spaces within the limit, a long word stays whole', () => {
  assert.deepEqual(wrapLines('Dukaan aap chalate hain. Instagram kaun chalaye?', 24), ['Dukaan aap chalate hain.', 'Instagram kaun chalaye?']);
  assert.deepEqual(wrapLines('supercalifragilistic word', 10), ['supercalifragilistic', 'word']);
  assert.deepEqual(wrapLines('   '), []);
});

test('cues cover the speech from start to end without gaps', () => {
  const text = 'Bas apne business ka naam likhein. Baaqi kaam Rulrr AI karega, minton mein tayyar.';
  const cues = captionCues(text, 200, 4520, {maxChars: 20, maxLines: 2});
  assert.ok(cues.length >= 2);
  assert.equal(cues[0]?.fromMs, 200);
  assert.equal(cues.at(-1)?.toMs, 4520);
  for (let i = 1; i < cues.length; i++) assert.equal(cues[i]?.fromMs, cues[i - 1]?.toMs);
  for (const c of cues) assert.ok(c.text.split('\n').length <= 2);
});

test('the cue at a moment, and nothing after the speech', () => {
  const cues = captionCues('Abhi sign up karein', 0, 1000);
  assert.equal(cueAt(cues, 500)?.text, 'Abhi sign up karein');
  assert.equal(cueAt(cues, 1000), null);
});

test('dashes and empty spans are refused', () => {
  assert.throws(() => captionCues('Abhi \u2014 karein', 0, 1000), /dashes/);
  assert.throws(() => captionCues('Abhi', 1000, 1000), /speech end/);
});
