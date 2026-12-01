// Formats and safe zones (HM-3626). Pure, no Remotion imports.
//
// Meta lays its own interface over the edges of a placement (the profile row and caption at the
// bottom of a Reel, the progress bar at the top of a Story), so words, logos and the call to
// action stay inside the safe zone. For 9:16 this follows Meta's Reels guidance: keep the top
// 14%, the bottom 35% and 6% on each side free. 4:5 and 1:1 feed placements carry less overlay,
// so they keep a 6% margin all round. Backgrounds and decoration may fill the whole frame.

export const FORMATS = {
  '9:16': {width: 1080, height: 1920},
  '4:5': {width: 1080, height: 1350},
  '1:1': {width: 1080, height: 1080},
} as const;

export type Format = keyof typeof FORMATS;
export const FORMAT_IDS = Object.keys(FORMATS) as Format[];

/** Fractions of the frame to keep clear on each side. */
export const SAFE_MARGINS: Record<Format, {top: number; bottom: number; left: number; right: number}> = {
  '9:16': {top: 0.14, bottom: 0.35, left: 0.06, right: 0.06},
  '4:5': {top: 0.06, bottom: 0.06, left: 0.06, right: 0.06},
  '1:1': {top: 0.06, bottom: 0.06, left: 0.06, right: 0.06},
};

export type Rect = {top: number; left: number; width: number; height: number};

/** The safe area in pixels. */
export const safeRect = (format: Format): Rect => {
  const {width, height} = FORMATS[format];
  const m = SAFE_MARGINS[format];
  const top = Math.round(height * m.top);
  const left = Math.round(width * m.left);
  return {
    top,
    left,
    width: width - left - Math.round(width * m.right),
    height: height - top - Math.round(height * m.bottom),
  };
};

/** True when the box sits wholly inside the format's safe area. */
export const insideSafe = (format: Format, box: Rect): boolean => {
  const s = safeRect(format);
  return box.left >= s.left && box.top >= s.top && box.left + box.width <= s.left + s.width && box.top + box.height <= s.top + s.height;
};

/** A composition id the Lobby and the Studio accept, such as Video-9x16. */
export const compositionId = (format: Format): string => `Video-${format.replace(':', 'x')}`;
