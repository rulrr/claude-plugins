import {z} from 'zod';
import {FORMAT_IDS} from './safe-zones';
import {FPS, maxFrames, timeline} from './timing';

// The video's inputs (HM-3626). Every word on screen and every spoken line comes in here, so the
// Studio shows them as editable props and the checks below run before a frame is drawn.

const DASHES = /[\u2013\u2014]/;
const ARABIC_SCRIPT = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;

/** On-screen copy: Roman Urdu, often mixed with English. No em or en dashes. */
const onScreen = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((s) => !DASHES.test(s), 'No em or en dashes in copy');

// HM-4043: Lobby media put in by id (lobby-file:<id>, lobby-voice:<id> in video_render's inputProps) is copied
// into the site by the Lobby and reaches the composition as lobby/<id>.<ext>, loaded with staticFile like any file.
const LOBBY = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const inPublic = (folder: string, exts: string) => new RegExp(`^(${folder}/[a-z0-9][a-z0-9._-]*|lobby/${LOBBY})\\.(${exts})$`);

export const sceneSchema = z.object({
  /** Short id, also the clip's file name: public/voice/<id>.mp3. */
  id: z.string().regex(/^[a-z][a-z0-9-]{0,31}$/, 'Lowercase letters, digits and hyphens'),
  /** The big line on screen, in Roman Urdu. */
  headline: onScreen(80),
  /** The Roman Urdu form of what the voice says, burned in as timed captions. Empty for none. */
  caption: z.string().trim().max(240).refine((s) => !DASHES.test(s), 'No em or en dashes in copy'),
  /** The spoken line in Urdu script, exactly as sent to voice_generate. */
  spoken: z
    .string()
    .trim()
    .min(1)
    .max(240)
    .refine((s) => ARABIC_SCRIPT.test(s), 'The spoken line is written in Urdu script')
    .refine((s) => !DASHES.test(s), 'No em or en dashes in copy'),
  /** The clip inside public/, such as voice/hook.mp3. Null keeps the scene silent (before voicing). Never a URL. */
  clip: z
    .string()
    .regex(inPublic('voice', 'mp3|wav|m4a'), 'A file in public/voice/ or a Lobby voice clip, never a URL')
    .nullable(),
  /**
   * A moving picture behind the scene (HM-3690): a Kling clip or talking avatar from the Lobby's
   * video_clip or video_avatar, downloaded into public/clips/. Never a URL.
   */
  video: z
    .string()
    .regex(inPublic('clips', 'mp4'), 'An .mp4 in public/clips/ or a Lobby clip, never a URL')
    .nullable()
    .optional(),
  /**
   * A still behind the scene (HM-4043) when it has no video: a Lobby image (image_generate, a
   * video_character still, a Library photo) or a picture in public/images/. Never a URL.
   */
  image: z
    .string()
    .regex(inPublic('images', 'png|jpg|jpeg|webp'), 'A picture in public/images/ or a Lobby image, never a URL')
    .nullable()
    .optional(),
  /** The video's own sound plays: a talking avatar carries the voice, so its scene has no clip. */
  videoSound: z.boolean().optional(),
  /** When speech ends in the clip, in milliseconds, from voice_generate's speech-to-text check. */
  speechEndMs: z.int().min(200).max(20_000),
  /** Frames the scene's animation needs whatever the voice does. */
  minFrames: z.int().min(1).max(600).optional(),
  /** Extra hold after the pad, in milliseconds (the last scene's call to action). */
  holdMs: z.int().min(0).max(5_000).optional(),
});

export const videoSchema = z
  .object({
    format: z.enum(FORMAT_IDS as [string, ...string[]]),
    /** Show each scene's caption as burned-in captions for sound-off viewers. */
    captions: z.boolean(),
    scenes: z.array(sceneSchema).min(1).max(12),
  })
  .superRefine((input, ctx) => {
    const ids = new Set<string>();
    input.scenes.forEach((s, i) => {
      if (s.videoSound && !s.video) ctx.addIssue({code: 'custom', path: ['scenes', i, 'videoSound'], message: 'videoSound needs a video'});
      if (s.image && s.video) ctx.addIssue({code: 'custom', path: ['scenes', i, 'image'], message: 'A scene shows a video or an image, not both'});
      if (s.videoSound && s.clip) ctx.addIssue({code: 'custom', path: ['scenes', i, 'clip'], message: 'A talking avatar carries its own voice: set clip to null'});
      if (ids.has(s.id)) ctx.addIssue({code: 'custom', path: ['scenes', i, 'id'], message: `Scene id ${s.id} is used twice`});
      ids.add(s.id);
    });
    const {total} = timeline(input.scenes, {fps: FPS});
    if (total > maxFrames(FPS)) {
      ctx.addIssue({code: 'custom', path: ['scenes'], message: `The voice makes the video ${total} frames long; the Lobby renders at most ${maxFrames(FPS)}`});
    }
  });

export type Scene = z.infer<typeof sceneSchema>;
export type VideoInput = z.infer<typeof videoSchema>;
