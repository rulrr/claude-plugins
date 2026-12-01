import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {captionCues, cueAt} from './lib/captions';
import {MIXED_FONT} from './lib/fonts';
import {safeRect, type Format} from './lib/safe-zones';
import {LEAD_FRAMES} from './lib/timing';

/**
 * Burned-in captions for one scene, placed at the bottom of the safe zone. Use inside the scene's
 * Sequence: frame 0 is the scene start, the voice starts LEAD_FRAMES later and ends at speechEndMs.
 */
export const Captions: React.FC<{format: Format; text: string; speechEndMs: number; color?: string}> = ({format, text, speechEndMs, color = '#FFFFFF'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (!text.trim()) return null;
  const leadMs = (LEAD_FRAMES * 1000) / fps;
  const cues = captionCues(text, leadMs, leadMs + speechEndMs);
  const cue = cueAt(cues, (frame * 1000) / fps);
  if (!cue) return null;
  const r = safeRect(format);
  return (
    <div
      style={{
        position: 'absolute',
        left: r.left,
        width: r.width,
        top: r.top + r.height - 200,
        height: 200,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        textAlign: 'center',
        whiteSpace: 'pre-line',
        unicodeBidi: 'plaintext',
        fontFamily: MIXED_FONT,
        fontWeight: 600,
        fontSize: 54,
        lineHeight: 1.25,
        color,
        textShadow: '0 3px 12px rgba(0,0,0,0.6)',
      }}
    >
      {cue.text}
    </div>
  );
};
