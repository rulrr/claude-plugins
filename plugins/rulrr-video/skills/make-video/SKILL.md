---
name: make-video
description: Make a voiced Rulrr video ad with Remotion 4.0.537 and the Lobby. Gets the script from the Lobby's own film writer (video_script, fact-checked against the business's room; Urdu script spoken, Roman Urdu on screen), voices each scene with the Lobby's voice_generate, can add Lobby characters, Kling moving shots and talking avatars (video_character, video_clip, video_avatar), times scenes to the measured speech end, previews in Remotion Studio, bundles, uploads and renders through the Lobby so the video lands in the Content Library as a draft.
when_to_use: Use when someone asks for a video, Reel, Story or video ad for Rulrr or a Rulrr market, or wants to voice, preview, render or file a Remotion video through the Lobby.
---

# Make a video with the Lobby

You build the video on this person's computer and Claude plan. The Lobby does only the steps that
need company keys: the voice (ElevenLabs), characters, moving shots and talking avatars (Gemini
and Kling), and the render (Remotion Lambda). Every call runs under
the person's own Lobby login and shows in the Lobby's audit log under their name. Every finished
video is a draft in the Content Library until a person approves it there. Nothing here publishes,
approves or spends ad money, and you never try to.

The Lobby tools come from this plugin's `lobby` MCP server (https://lobby.rulrr.com/api/mcp):
`video_script_goals`, `video_script`, `video_script_status`, `video_script_revise`, `voice_list`,
`voice_generate`, `image_generate`, `video_character`, `video_clip`, `video_avatar`,
`video_clip_status`, `media_file`,
`video_site_upload`, `video_site_commit`, `video_render`, `video_status`, and
`query`, `room_read` and `business_learn` for the business. The first call opens the person's browser to sign in to the Lobby; if a tool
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
  with `staticFile()`.
- Lobby media moves by id, never through this computer. Voice clips, characters, Kling clips,
  talking avatars, `image_generate` images and Content Library files each come back with a `ref`
  (`lobby-voice:<id>` or `lobby-file:<id>`). Put that ref in `video_render`'s `inputProps`; the
  Lobby copies the file into the site and hands the composition `lobby/<id>.<ext>`, which it loads
  with `staticFile()`. You do not download, bundle or upload Lobby media. `media_file` gives the
  ref and a short link for any Lobby file id. Download a file only so a person can preview it in
  the Studio.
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

Ask, in one message, for what you do not already know: the business the video is for, the goal
and audience, the market, the format (9:16 Reel or Story, 4:5 feed, 1:1), the length (keep 15 to 30 seconds; the Lobby takes up
to 90), the call to action, and the voice (gender, tone).

## 2. Script

The Lobby writes the script, the same way it writes its own films: from what it learned about the
business (its room), a goal from the playbook, three directions in parallel, and a fact-check that
changes only claims the room does not support. You do not write the script yourself.

1. Find the business. Ask which business the video is for if you do not know. Find its id
   (`entityId`) with `query`, searching the businesses by name, and confirm the match with the
   person when there is more than one. Then read it with `room_read`. If it has no room yet (or
   `video_script` answers `room_not_learned`), build one with `business_learn` first and tell the
   person it takes a few minutes.
2. Pick a goal. Call `video_script_goals` with the business's `entityId` and offer the goals
   (name, brief, default length) that fit the brief; use the goal's `id`.
3. Call `video_script` with a fresh `requestId` (a new uuid), `entityId`, `goalId`, `seconds`
   (the goal's default when the person has no length), and the person's `note` and `brief`
   (`mustSay` lines said word for word, `avoid`, `audience`) when they gave them. Leave `language`
   out for the market's own language (Urdu for Pakistan). It answers at once with a `jobId`: the
   Lobby writes in the background, which takes a minute or two and spends its model budget.
4. Call `video_script_status` with the `jobId` every 15 seconds until `state` is `done` (the
   scripts are in the answer), `failed` (with the reason) or `stopped`. After a timeout or a
   network error on any script call, check `video_script_status` (or call again with the same
   `requestId`, which returns the same job); never start a second job for the same scripts. A
   person has one script job writing at a time (`script_in_progress` names it: check its status)
   and a daily number of them (`script_quota_reached`). A refusal or failure
   (`model_budget_reached`, `script_quota_reached`, `forbidden`) is reported to the person as it
   is; do not retry in a loop. `job_stop` stops a job the person no longer wants.
5. Show the person all three scripts: each one's direction, idea, the beats as a table (time,
   what we see, what is said, on-screen text) and `fixes`, what the fact-check changed. A script
   with an `error` failed; say so and show the others.
6. Let them pick one, or ask for changes. For changes call `video_script_revise` with a fresh
   `requestId`, the `entityId`, the picked script (`direction` and `text`, or its `beats`) and
   their note in `note`, follow its `jobId` with `video_script_status`, and show the revised
   script. Ask `video_script` again only for new directions.
7. Map the picked script into `src/script.ts`. Each script comes with `scenes` already mapped
   from its beats, one scene per beat in order:
   - `id`: `hook` for the first beat, `cta` for the last, `scene-2`, `scene-3` and so on between;
   - `spoken`: the beat's `say` (what is said), with stage directions in round or square brackets
     or between stars left out;
   - `headline`: the beat's `text` (the on-screen text);
   - `caption`: empty, because the writer does not give the Roman Urdu of what is said. When the
     person wants burned-in captions, write the Roman Urdu of each spoken line letter for letter
     (the same words, nothing added), show it to them, and set it only with their OK;
   - `clip`: null and `speechEndMs`: the beat's length, until voicing sets both.
   Use the `scenes` as given; do not change their words.

Urdu: the voice reads Urdu script, and Roman Urdu read aloud sounds wrong, so every `spoken` line
must be in Urdu script and every `headline` in Roman Urdu. The Lobby does not convert or invent
words: each script reports `sayScript` and `textScript` (`arabic`, `latin`, `mixed`), `urduReady`,
and `issues` naming each beat the scaffold would refuse, each spoken line with Latin words (only
brand names such as Rulrr, Instagram and WhatsApp may stay in Latin letters) and each on-screen
line with an Urdu-script word. When `urduReady` is false, show the person
the flagged lines. Either revise with `video_script_revise` and a note such as "every spoken line
in Urdu script, every on-screen line in Roman Urdu", or, with the person's OK on each line, write
the same words in the other script letter for letter. Never voice a Roman Urdu line.

Last, check the script against the copy rules above (no dashes, no price or trial that is not an
approved claim, no customer personal data, each spoken line under about 15 words) and show any
line that breaks one. Get the person's OK on the final script before voicing, because voicing
spends the company's ElevenLabs characters.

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
3. Keep each line's `ref` (`lobby-voice:<clipId>`) and speech end. In the props you render with
   (step 10), set the scene's `clip` to that ref and `speechEndMs` to the speech end the tool
   reported. Never use the file's length: it carries trailing silence.
4. Only when a person will preview in the Studio: download the clip (the link is short lived) to
   `public/voice/<scene id>.mp3` with `curl -fsS -o public/voice/<id>.mp3 "<download link>"` and
   set `clip` in `src/script.ts` to `'voice/<id>.mp3'`.

The speech-to-text check: compare the transcript with the line. When the tool flags a mismatch,
the voice misread a word (on Dec 1 "bana" came out as "panah", shelter). Show the person the
line and the transcript, fix the spelling or add vowel marks in `spoken`, and voice that scene
once more. If it is still flagged, stop and let the person decide. Never loop. An unchanged line
comes back from the cache at no cost, so only lines you changed are voiced again.

If `voice_generate` refuses for quota or balance, tell the person the reason it gives and stop.

## 4a. Characters, moving shots and talking avatars (optional)

Only when the person wants people or movement on screen. Each one costs real money (a Kling
second is $0.28, a talking second $0.35) and counts against the person's daily clip caps (6 clips
or avatars and 60 Kling seconds by default, and a company cap above them), so confirm with the
person before each, and never make one they did not ask for.

1. A character: call `video_character` with a fresh `requestId` and `look` (in English: age,
   clothes, expression, what they do), and `entityId` for the business they work at, or `actorId`
   to reuse a film actor (`film_actors`). No real or famous people.
2. A moving shot: call `video_clip` with a fresh `requestId`, an `imageFileId` (the character's
   `fileId`, an `image_generate` image's `fileId`, or a business photo from `room_read` that is
   real and has no lettering), `motion`
   (one or two English sentences on what moves) and `seconds` (5 or 10).
3. A talking character: voice the line with `voice_generate` first, then call `video_avatar` with
   the character's `fileId` as `imageFileId`, the line's `clipId` as `voiceClipId`, and an optional
   `direction` about manner. The clip is as long as the voice, 20 seconds at most (the longest line a scene takes).
4. Each answers at once with a `jobId`. Call `video_clip_status` every 30 seconds until `state` is
   `done` (a character in under a minute, a clip in five to ten), `failed` or `stopped`. After a
   timeout, check the status or ask again with the same `requestId`; never ask with a new one for
   the same thing, which would pay twice.
5. When it is done, `video_clip_status` gives the result's `fileId` and `ref`
   (`lobby-file:<fileId>`). In the props you render with, set the scene's `video` to that ref. For
   a talking avatar also set `videoSound` to true and `clip` to null (the avatar carries the
   voice), and keep the line's `speechEndMs`. `Video.tsx` plays it with `<OffthreadVideo>` behind
   the words.
6. A still on screen as it is (a character, an `image_generate` image, a Library photo): set the
   scene's `image` to its ref; `Video.tsx` shows it behind the words with a slow push in. A scene
   has a `video` or an `image`, not both.
7. Only for a Studio preview: download with the `url` (15 minutes; ask again for a fresh one) into
   `public/clips/<name>.mp4` or `public/images/<name>.png` and point `src/script.ts` at that path.

Never ask for words, subtitles, captions or a logo in a prompt (`clip_prompt_has_text`): Kling
draws them as gibberish, so words always go on in Remotion. A photo with lettering is refused
(`clip_image_has_text`). `clip_quota_reached` and `model_budget_reached` are reported to the person
as they are. `clip_provider_busy` means Kling is at its own limit: nothing was charged; ask again
in a few minutes with a new `requestId`. A clip is a file for this video, never published: it
reaches people only inside the rendered draft a person approves. Media passed by ref is not
in the bundle, so it does not count against the 50 MB zip; a render takes at most 24 Lobby files.
Clips you download for a preview count: `npm run check` takes `.mp4` files in `public/clips/` up
to 20 MB each and all of `public/` up to 45 MB.

## 5. Timing

Scene length comes from the voice: lead frames, then the speech up to its measured end, then a
600 ms pad, never shorter than the scene's `minFrames` (what its animation needs). Set `minFrames`
on scenes with longer animations, and `holdMs` on the last scene to hold the call to action.
`Root.tsx` sums the scenes into the composition length, so you never set durations by hand.
If the total goes past 90 seconds, shorten lines.

## 6. Build the scenes

Edit `src/Video.tsx`: a scene per entry, text inside `SafeArea`, `Captions` when `captions` is on,
the clip in a `Sequence` from `LEAD_FRAMES`, a Lobby clip in `<OffthreadVideo>` (the scaffold's
`SceneVideo`; never `<Video>` with a URL). Use `URDU_FONT` with `dir="rtl"` for any Urdu script
on screen. Animate with `spring` and `interpolate` from `remotion`. Images and logos go in
`public/` and load with `staticFile()`.

## 7. Preview in the Studio

Only when a person wants to watch before it renders. With nobody watching, skip it: the render
takes Lobby media by ref and needs nothing on this computer but the bundle.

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

Call `video_render` with a fresh `requestId`, the site id, `compositionId` and `inputProps`, and
nothing else. `inputProps` is the whole script (`format`, `captions`, `scenes`) with every Lobby
voice, clip and still given by its ref, for example
`{"clip": "lobby-voice:<clipId>", "video": "lobby-file:<fileId>"}`. The Lobby checks each one is
yours to use and copies it into the site before rendering; `site_media_not_found` or
`site_media_type` names the ref it refused. The same site renders again with new refs, so a
changed clip or still needs no new bundle. Always pass `compositionId`: the scaffold has one composition per format
(`Video-9x16`, `Video-4x5` and `Video-1x1`), so leaving it out is refused with `composition_required`, which
names the ids the site has. Never pass `market`, `voiceId`, `templateId`, `version` or `inputs`
on a site render: those are for templates, and a market is refused with `market_not_for_site`
(the voice was already checked when `voice_generate` made the clips). The Lobby checks the
composition's limits (90 seconds, 1080x1920 or 1920x1080 at most, 60 fps, h264) and returns a
job id. Then call `video_status` with the job id every 10 to 15 seconds until it reports the
video filed, with its download link and Content Library asset id. Each call reads the render's
progress live, and a finished render is filed within that call or the next, so a render that
reads "rendering" is still working: never render it again. A render failure or a refusal for
caps comes with a reason: report it, do not retry in a loop.

## 11. Review the draft

Download the file from `video_status`'s link, check its length matches the Studio, and tell the
person:

- the Content Library asset id and that the video is a draft,
- what to check before approving: the words match the voice, nothing sits under Meta's interface
  at the top or bottom, no claim that is not approved, captions readable with the sound off,
- that a person approves it in the Content Library; you do not.

Keep the project folder: the person may want changes, and a new render only needs steps 8 to 11.
