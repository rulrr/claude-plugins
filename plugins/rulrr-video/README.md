# rulrr-video

Rulrr's Claude Code plugin for making voiced video ads (Video Studio, HM-3626). The Lobby writes
the script with its own film writer (HM-3681): three directions from what it learned about the
business, fact-checked against it. Claude builds a Remotion 4.0.537 video from it on your computer
and your Claude plan; the Lobby makes the voice and the render, and files the finished video in
the Content Library as a draft.

## Install

You need Node 24 or newer and a Lobby account that can make videos (content.video.create, which
Lobby admins have).

```bash
claude plugin marketplace add rulrr/claude-plugins
claude plugin install rulrr-video@rulrr-team
```

Without a GitHub SSH key, set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1` first. If you connected the Lobby
to Claude Code before with a hand-made token, remove that first: `claude mcp remove lobby -s user`.

## Connect to the Lobby

The plugin adds the Lobby's MCP server (https://lobby.rulrr.com/api/mcp). The first Lobby tool
call opens your browser to sign in to the Lobby with your own account, the same OAuth login a
person's Claude uses today. No token is stored in this repository or in the plugin; Claude Code
keeps your login in its own credential store. To sign in again, run `/mcp` and pick the `lobby`
server.

## Use

Ask Claude for a video in plain words, for example "make a 20 second Reel for Karachi Biryani
House with a male Urdu voice". The `make-video` skill takes it from there: the business and a
goal, three Lobby scripts written in the background to pick from or revise (`video_script_goals`,
`video_script`, `video_script_status`, `video_script_revise`), voice, characters, moving shots and talking avatars when asked for (`video_character`,
`video_clip`, `video_avatar`, `video_clip_status`), timing, Studio preview, bundle, upload, render, and the draft in the
Content Library. The business needs a creative room in the Lobby; `business_learn` builds one.

## What is inside

| Path | What it is |
|---|---|
| `skills/make-video/SKILL.md` | The method and the rules |
| `scaffold/` | The project Claude copies for each video: Remotion 4.0.537 pinned with its lockfile, timing, caption and safe-zone helpers, OFL fonts with licences |
| `scaffold/scripts/check-versions.mjs` | Fails when any Remotion package is not exactly 4.0.537 (runs before every bundle) |
| `scaffold/scripts/check-rules.mjs` | Fails on network fetches in compositions, fonts without licences, unlicensed music or footage, video that is not .mp4, and clips too large for the bundle |
| `scaffold/scripts/check-bundle.mjs` | Fails on a bundle the Lobby's video_site_commit would refuse |
| `.mcp.json` | The Lobby connection |

Changing the Remotion version is a deliberate change made together with the Lobby's render
function and the templates in video/; never bump it here alone.
