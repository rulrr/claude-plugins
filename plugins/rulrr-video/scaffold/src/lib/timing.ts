// Scene timing from the voice (HM-3626), the same method as the Lobby's sign-up Reel (video/).
// Each scene lasts from its start, through a short lead, to the measured speech end of its clip
// plus a pad, and never shorter than the frames its animation needs. So a slower voice or a
// longer line never cuts a scene short, and the speech end comes from voice_generate's
// speech-to-text check, never from a guess or the clip's file length (which carries silence).

export const FPS = 30;
/** Frames before each scene's voice line starts. */
export const LEAD_FRAMES = 6;
/** Silence after the speech ends, in milliseconds. */
export const PAD_MS = 600;
/** Frames a scene gets at least, when it names no minimum of its own. */
export const DEFAULT_MIN_FRAMES = 45;
/** Longest video the Lobby's user render lane accepts, in seconds. */
export const MAX_SECONDS = 90;

export type SceneTiming = {
  id: string;
  /** When speech ends in this scene's clip, from voice_generate's speech-to-text check. */
  speechEndMs: number;
  /** Frames the scene's animation needs whatever the voice does. */
  minFrames?: number | undefined;
  /** Extra hold after the pad, such as on the last call to action. */
  holdMs?: number | undefined;
};

export type TimingOptions = {fps?: number; padMs?: number; leadFrames?: number};

export type PlacedScene = {id: string; from: number; durationInFrames: number};

export const msToFrames = (ms: number, fps = FPS): number => Math.ceil((ms * fps) / 1000);

export const sceneFrames = (scene: SceneTiming, {fps = FPS, padMs = PAD_MS, leadFrames = LEAD_FRAMES}: TimingOptions = {}): number => {
  if (!Number.isFinite(scene.speechEndMs) || scene.speechEndMs < 0) {
    throw new Error(`Scene ${scene.id} has no speech end; run voice_generate and copy its speechEndMs`);
  }
  // integer math in milliseconds, so the same input always gives the same frame count
  const need = msToFrames(scene.speechEndMs + padMs + (scene.holdMs ?? 0), fps) + leadFrames;
  return Math.max(scene.minFrames ?? DEFAULT_MIN_FRAMES, need);
};

/** Places scenes back to back. `total` is the composition's durationInFrames. */
export const timeline = (scenes: SceneTiming[], options: TimingOptions = {}): {scenes: PlacedScene[]; total: number} => {
  let from = 0;
  const placed = scenes.map((scene) => {
    const durationInFrames = sceneFrames(scene, options);
    const at = {id: scene.id, from, durationInFrames};
    from += durationInFrames;
    return at;
  });
  return {scenes: placed, total: from};
};

/** The longest composition, in frames, that the Lobby will render. */
export const maxFrames = (fps = FPS): number => MAX_SECONDS * fps;
