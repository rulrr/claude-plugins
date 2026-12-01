---
name: make-video
description: Make a voiced Rulrr video ad with Remotion 4.0.537 and the Lobby. Writes the script (Urdu script spoken, Roman Urdu on screen), voices each scene with the Lobby's voice_generate, times scenes to the measured speech end, previews in Remotion Studio, bundles, uploads and renders through the Lobby so the video lands in the Content Library as a draft.
when_to_use: Use when someone asks for a video, Reel, Story or video ad for Rulrr or a Rulrr market, or wants to voice, preview, render or file a Remotion video through the Lobby.
---

# Make a video with the Lobby

You build the video on this person's computer and Claude plan. The Lobby does only the steps that
need company keys: the voice (ElevenLabs) and the render (Remotion Lambda). Every call runs under
the person's own Lobby login and shows in the Lobby's audit log under their name. Every finished
video is a draft in the Content Library until a person approves it there. Nothing here publishes,
approves or spends ad money, and you never try to.

The Lobby tools come from this plugin's `lobby` MCP server (https://lobby.rulrr.com/api/mcp):
`voice_list`, `voice_generate`, `video_site_upload`, `video_site_commit`, `video_render`,
`video_status`. The first call opens the person's browser to sign in to the Lobby; if a tool
answers unauthorized or forbidden, ask them to run `/mcp`, pick this plugin's `lobby` server and sign
in again. They need the Lobby permission to make videos (content.video.create); an admin grants
it. Read each tool's input schema before calling it: when a field below differs from the schema,
the schema wins.

## Rules (every video)

- Remotion and every `@remotion/*` package stay at exactly 4.0.537. The Lobby renders only that
  version and refuses any other bundle. Never run `npm install <pkg>@latest`, `npx remotion
  upgrade` or add a caret range. `npm run check` fails on any drift.
- No network fetches in compositions: no `fetch`, no remote URL, no Google Fonts, no remote
  images or audio. The render lane has no internet. Every asset lives in `public/` and is loaded
  with `staticFile()`. Voice clips are saved into `public/voice/` and bundled.
- Fonts are the bundled OFL fonts (Poppins, Noto Nastaliq Urdu) with their licences beside them.
  A new font goes in `public/fonts/<family>/` with its licence file, and only if its licence
  allows embedding in videos.
- No unlicensed music. No music by default. A track or sound effect is added only when the
  person gives you a file and its licence covers paid social ads; list it in
  `public/LICENSES.txt`. Never download music from the internet.
- Copy: no em dashes or en dashes anywhere. No price, discount or free trial claim unless the
  person gives you one already approved in the Content Library. No AI made faces of real or
  famous people, and no national or religious symbols as decoration.
- Do not put customer personal data (names, phone numbers, emails of real customers) in prompts,
  scripts or videos.
- Words, logos and buttons stay inside the safe zone (`SafeArea`); backgrounds may fill the frame.

## 1. Brief

Ask, in one message, for what you do not already know: the goal and audience, the market, the
format (9:16 Reel or Story, 4:5 feed, 1:1), the length (keep 15 to 30 seconds; the Lobby takes up
to 90), the call to action, and the voice (gender, tone).

## 2. Script

Write one scene per spoken line, usually 3 to 6 scenes. For each scene write three things:

- `headline`: the big line on screen, in Roman Urdu (English words mixed in as people say them).
- `caption`: the Roman Urdu form of what the voice says, burned in for sound-off viewers.
- `spoken`: the same line in Urdu script, exactly what the voice reads. The voice reads Urdu
  script; Roman Urdu read aloud sounds wrong.

For other markets use that market's language on both sides. Keep each spoken line under about 15
words. Show the script as a table and get the person's OK before voicing, because voicing spends
the company's ElevenLabs characters.

## 3. Start the project

```bash
cp -R "${CLAUDE_PLUGIN_ROOT}/scaffold" ./<video-name>
cd ./<video-name>
npm ci
npm run check
```

`npm ci` installs exactly the lockfile, so every Remotion package is 4.0.537. Use `npm ci`, never
`npm install`. Node 24 or newer is required. Then put the script into `src/script.ts`.

The scaffold gives you:

- `src/lib/timing.ts`: scene length from the speech end plus a pad (`timeline`, `sceneFrames`).
- `src/lib/captions.ts` and `src/Captions.tsx`: timed caption cues across each spoken line.
- `src/lib/safe-zones.ts` and `src/SafeArea.tsx`: 9:16, 4:5 and 1:1 safe zones, and a guide
  drawn in the Studio only.
- `src/lib/fonts.ts`: loads the bundled fonts; `MIXED_FONT` for Roman Urdu, `URDU_FONT` for Urdu
  script lines.
- `src/lib/schema.ts`: the input checks (Urdu script spoken, no dashes, clips only from
  `public/voice/`, 90 seconds at most).
- `scripts/check-versions.mjs`, `scripts/check-rules.mjs`, `scripts/check-bundle.mjs`: run by
  `npm run bundle` before and after bundling.

## 4. Voice

1. Call `voice_list` for the market and offer the approved voices that fit the brief. Use only a
   voice from that list.
2. Call `voice_generate` once per scene with the scene's `spoken` text and the chosen voice. It
   checks the balance, makes or reuses a cached clip, and answers with a download link, the
   clip's length, the speech end time and a speech-to-text check of the clip.
3. Download each clip right away (the link is short lived) to `public/voice/<scene id>.mp3`:
   `curl -fsS -o public/voice/<id>.mp3 "<download link>"`.
4. In `src/script.ts` set the scene's `clip` to `'voice/<id>.mp3'` and `speechEndMs` to the
   speech end the tool reported. Never use the file's length: it carries trailing silence.

The speech-to-text check: compare the transcript with the line. When the tool flags a mismatch,
the voice misread a word (on Dec 1 "bana" came out as "panah", shelter). Show the person the
line and the transcript, fix the spelling or add vowel marks in `spoken`, and voice that scene
once more. If it is still flagged, stop and let the person decide. Never loop. An unchanged line
comes back from the cache at no cost, so only lines you changed are voiced again.

If `voice_generate` refuses for quota or balance, tell the person the reason it gives and stop.

## 5. Timing

Scene length comes from the voice: lead frames, then the speech up to its measured end, then a
600 ms pad, never shorter than the scene's `minFrames` (what its animation needs). Set `minFrames`
on scenes with longer animations, and `holdMs` on the last scene to hold the call to action.
`Root.tsx` sums the scenes into the composition length, so you never set durations by hand.
If the total goes past 90 seconds, shorten lines.

## 6. Build the scenes

Edit `src/Video.tsx`: a scene per entry, text inside `SafeArea`, `Captions` when `captions` is on,
the clip in a `Sequence` from `LEAD_FRAMES`. Use `URDU_FONT` with `dir="rtl"` for any Urdu script
on screen. Animate with `spring` and `interpolate` from `remotion`. Images and logos go in
`public/` and load with `staticFile()`.

## 7. Preview in the Studio

```bash
npm run studio
```

The person watches the composition for the script's format (such as `Video-9x16`) with the real
voice. The dashed outline is the safe zone; it is not rendered. Fix lines or timing and preview
again. A changed spoken line needs `voice_generate` again and a new `speechEndMs`.

## 8. Bundle and zip

```bash
npm run bundle
cd build && zip -qr ../site.zip . && cd ..
ls -l site.zip
```

`npm run bundle` runs the version check and the rules check first and the bundle check after;
fix whatever they report, never skip them. Zip the contents of `build/`, not the folder, so
`index.html` is at the top of the zip. The zip must be under 50 MB. On Windows without `zip`, use
`tar -a -c -f ..\site.zip *` inside `build`.

## 9. Upload and commit

1. Call `video_site_upload`. It answers with an `uploadId`, a `url`, its form `fields` and a
   ready `curl` line, valid for 15 minutes. The link is a multipart form POST, not a PUT: from the
   folder that holds `site.zip`, run the answer's `curl` line exactly as returned, copied whole,
   with nothing added, removed or reordered (every field goes first and the file last, as S3
   requires). Never build your own upload command and never upload with a PUT; S3 refuses both.
   If the link has expired, call `video_site_upload` again for a new one.
2. Call `video_site_commit` with the answer's `uploadId`. The Lobby unpacks and checks the bundle and
   returns a site id. A refusal names the reason (a file type, a path, the Remotion version, the
   size): fix it, bundle, zip and upload again.

## 10. Render

Call `video_render` with the site id and the composition id (such as `Video-9x16`). The Lobby
checks the composition's limits (90 seconds, 1080x1920 or 1920x1080 at most, 60 fps, h264) and
returns a job id. Then call `video_status` with the job id every 10 to 15 seconds until it
reports the video filed, with its download link and Content Library asset id. A render failure
or a refusal for caps comes with a reason: report it, do not retry in a loop.

## 11. Review the draft

Download the file from `video_status`'s link, check its length matches the Studio, and tell the
person:

- the Content Library asset id and that the video is a draft,
- what to check before approving: the words match the voice, nothing sits under Meta's interface
  at the top or bottom, no claim that is not approved, captions readable with the sound off,
- that a person approves it in the Content Library; you do not.

Keep the project folder: the person may want changes, and a new render only needs steps 8 to 11.
