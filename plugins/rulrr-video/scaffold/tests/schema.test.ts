import assert from 'node:assert/strict';
import {test} from 'node:test';
import {videoSchema} from '../src/lib/schema';
import {script} from '../src/script';

const scene = script.scenes[0]!;

test('the starting script is valid', () => {
  assert.equal(videoSchema.safeParse(script).success, true);
});

test('the spoken line must be Urdu script, the screen takes Roman Urdu', () => {
  const bad = {...script, scenes: [{...scene, spoken: 'Dukaan aap chalate hain'}]};
  assert.equal(videoSchema.safeParse(bad).success, false);
});

test('a clip is a file in public/voice/, never a URL', () => {
  assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, clip: 'voice/hook.mp3'}]}).success, true);
  for (const clip of ['https://example.org/hook.mp3', '../hook.mp3', 'music/song.mp3']) {
    assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, clip}]}).success, false, clip);
  }
});

test('a scene video is an .mp4 in public/clips/, and a talking one carries the voice instead of a clip', () => {
  assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, video: 'clips/hook.mp4'}]}).success, true);
  assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, video: 'clips/talk.mp4', videoSound: true, clip: null}]}).success, true);
  for (const video of ['https://example.org/a.mp4', 'voice/hook.mp4', 'clips/a.mov', '../clips/a.mp4']) {
    assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, video}]}).success, false, video);
  }
  assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, video: 'clips/talk.mp4', videoSound: true, clip: 'voice/hook.mp3'}]}).success, false, 'two voices at once');
  assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, videoSound: true}]}).success, false, 'sound with no video');
});

test('em dashes are refused on screen', () => {
  assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, headline: 'Abhi \u2014 karein'}]}).success, false);
});

test('scene ids are unique', () => {
  assert.equal(videoSchema.safeParse({...script, scenes: [scene, scene]}).success, false);
});

test('a voice that runs past 90 seconds is refused', () => {
  const long = Array.from({length: 6}, (_, i) => ({...scene, id: `s${i}`, speechEndMs: 16_000}));
  assert.equal(videoSchema.safeParse({...script, scenes: long}).success, false);
});

test('HM-4043: Lobby media copied in by id plays from lobby/<id>, and a scene may stand on a still', () => {
  const id = '10fb4d3f-1195-4625-82ff-1d188efd216a';
  assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, video: `lobby/${id}.mp4`}]}).success, true);
  assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, clip: `lobby/${id}.mp3`}]}).success, true);
  for (const image of [`lobby/${id}.png`, `lobby/${id}.jpg`, `lobby/${id}.webp`, 'images/chef.png']) {
    assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, image}]}).success, true, image);
  }
  for (const image of [`lobby-file:${id}`, `https://lobby.rulrr.com/api/video/files/${id}`, 'lobby/chef.png', `lobby/${id}.gif`, `../lobby/${id}.png`]) {
    assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, image}]}).success, false, image);
  }
  assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, video: `lobby/${id}.png`}]}).success, false, 'a still is not a video');
  assert.equal(videoSchema.safeParse({...script, scenes: [{...scene, image: 'images/a.png', video: 'clips/a.mp4'}]}).success, false, 'one or the other');
});
