import React from 'react';
import {AbsoluteFill, Html5Audio, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Captions} from './Captions';
import {MIXED_FONT} from './lib/fonts';
import type {Format} from './lib/safe-zones';
import type {Scene, VideoInput} from './lib/schema';
import {LEAD_FRAMES, timeline} from './lib/timing';
import {SafeArea, SafeZoneGuide} from './SafeArea';

// The starting composition: one scene per spoken line, timed to the voice. Restyle freely; keep
// the rules: words inside SafeArea, assets from public/ through staticFile(), nothing fetched.

const C = {bg: '#06281C', bg2: '#0B3A29', cream: '#FFF8EC', accent: '#FFB020'};

const Headline: React.FC<{text: string; len: number}> = ({text, len}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rise = spring({frame, fps, config: {damping: 16, mass: 0.7}});
  const fade = interpolate(frame, [len - 10, len], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{opacity: rise * fade, transform: `translateY(${(1 - rise) * 60}px)`, fontFamily: MIXED_FONT, fontWeight: 800, fontSize: 88, lineHeight: 1.12, color: C.cream, unicodeBidi: 'plaintext'}}>
      {text}
    </div>
  );
};

// HM-3690: a Lobby clip fills the frame behind the words. A silent move starts with the scene; a
// talking avatar starts after the lead, like a voice clip, so its speech end is the scene's.
const SceneVideo: React.FC<{src: string; sound: boolean}> = ({src, sound}) => {
  const video = <OffthreadVideo src={staticFile(src)} muted={!sound} style={{width: '100%', height: '100%', objectFit: 'cover'}} />;
  return sound ? (
    <Sequence from={LEAD_FRAMES}>
      <AbsoluteFill>{video}</AbsoluteFill>
    </Sequence>
  ) : (
    <AbsoluteFill>{video}</AbsoluteFill>
  );
};

// HM-4043: a still (a generated image, a character) fills the frame behind the words, with a slow push in.
const SceneImage: React.FC<{src: string; len: number}> = ({src, len}) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, Math.max(1, len)], [1, 1.08], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale})`}} />
    </AbsoluteFill>
  );
};

const SceneView: React.FC<{scene: Scene; format: Format; captions: boolean; len: number}> = ({scene, format, captions, len}) => (
  <AbsoluteFill>
    {scene.video ? <SceneVideo src={scene.video} sound={Boolean(scene.videoSound)} /> : scene.image ? <SceneImage src={scene.image} len={len} /> : null}
    <SafeArea format={format} style={{justifyContent: 'center'}}>
      <Headline text={scene.headline} len={len} />
    </SafeArea>
    {captions ? <Captions format={format} text={scene.caption} speechEndMs={scene.speechEndMs} color={C.accent} /> : null}
    {scene.clip ? (
      <Sequence from={LEAD_FRAMES}>
        <Html5Audio src={staticFile(scene.clip)} />
      </Sequence>
    ) : null}
  </AbsoluteFill>
);

export const Video: React.FC<VideoInput> = (input) => {
  const format = input.format as Format;
  const t = timeline(input.scenes);
  return (
    <AbsoluteFill style={{background: `linear-gradient(170deg, ${C.bg2} 0%, ${C.bg} 70%)`}}>
      {t.scenes.map((placed, i) => {
        const scene = input.scenes[i];
        if (!scene) return null;
        return (
          <Sequence key={placed.id} name={placed.id} from={placed.from} durationInFrames={placed.durationInFrames}>
            <SceneView scene={scene} format={format} captions={input.captions} len={placed.durationInFrames} />
          </Sequence>
        );
      })}
      <SafeZoneGuide format={format} />
    </AbsoluteFill>
  );
};
