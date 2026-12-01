// Burned-in captions for sound-off viewers (HM-3626). Pure functions, no Remotion imports, so
// they are tested in CI and work the same in the Studio and in a render.
//
// The voice speaks Urdu script; the screen shows Roman Urdu. A scene's caption is the Roman Urdu
// form of what is said, split into short lines and timed across the speech: from the voice's
// lead to the measured speech end, each cue getting time in proportion to its letters.

export type CaptionCue = {text: string; fromMs: number; toMs: number};
export type CaptionOptions = {
  /** Characters per line; 32 reads well at 9:16 in the safe zone at about 54 px. */
  maxChars?: number;
  /** Lines per cue. */
  maxLines?: number;
};

const DASHES = /[\u2013\u2014]/;

/** Breaks text into lines of at most maxChars, at spaces. A longer word stays whole on its own line. */
export const wrapLines = (text: string, maxChars = 32): string[] => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (!line) line = word;
    else if (line.length + 1 + word.length <= maxChars) line += ` ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
};

/** Cues for one scene's caption, between the start of speech and its measured end, in milliseconds. */
export const captionCues = (text: string, startMs: number, endMs: number, {maxChars = 32, maxLines = 2}: CaptionOptions = {}): CaptionCue[] => {
  if (DASHES.test(text)) throw new Error('No em or en dashes in captions');
  if (endMs <= startMs) throw new Error('A caption needs a speech end after its start');
  const lines = wrapLines(text, maxChars);
  const groups: string[] = [];
  for (let i = 0; i < lines.length; i += maxLines) groups.push(lines.slice(i, i + maxLines).join('\n'));
  const weights = groups.map((g) => g.replace(/\s/g, '').length || 1);
  const total = weights.reduce((a, b) => a + b, 0);
  const span = endMs - startMs;
  let at = startMs;
  return groups.map((group, i) => {
    const toMs = i === groups.length - 1 ? endMs : Math.round(at + (span * (weights[i] ?? 1)) / total);
    const cue = {text: group, fromMs: at, toMs};
    at = toMs;
    return cue;
  });
};

/** The cue showing at a moment, or null between cues and after the speech. */
export const cueAt = (cues: CaptionCue[], ms: number): CaptionCue | null =>
  cues.find((c) => ms >= c.fromMs && ms < c.toMs) ?? null;
