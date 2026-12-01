import React from 'react';
import {AbsoluteFill, getRemotionEnvironment} from 'remotion';
import {safeRect, type Format} from './lib/safe-zones';

/** Lays its children out inside the format's safe zone. Put every word, logo and button in here. */
export const SafeArea: React.FC<{format: Format; children: React.ReactNode; style?: React.CSSProperties}> = ({format, children, style}) => {
  const r = safeRect(format);
  return (
    <div style={{position: 'absolute', top: r.top, left: r.left, width: r.width, height: r.height, display: 'flex', flexDirection: 'column', ...style}}>
      {children}
    </div>
  );
};

/** Outlines the safe zone in the Studio only; never drawn in a render. */
export const SafeZoneGuide: React.FC<{format: Format}> = ({format}) => {
  if (!getRemotionEnvironment().isStudio) return null;
  const r = safeRect(format);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', top: r.top, left: r.left, width: r.width, height: r.height, outline: '3px dashed rgba(255,0,128,0.7)'}} />
    </AbsoluteFill>
  );
};
