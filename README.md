# Stickman Studio

Turns a script and a voiceover MP3 into a vertical (1080x1920, 30fps) stickman explainer video for YouTube Shorts.

## Structure

| Path | What |
| --- | --- |
| `public/` | Dashboard (paste script, drop MP3, create) |
| `server/` | Express API that stages inputs and runs the render |
| `remotion-app/` | Remotion project with the `MainVideo` composition |
| `workspace/` | Active `script.txt` / `voiceover.mp3` (`reference/` holds style screenshots) |
| `out/` | Rendered videos |

## Requirements

- Node.js 20+
- Python 3.10+ with `pip install faster-whisper`
- ffmpeg / ffprobe on `PATH`

## Setup

```bash
npm install
cd remotion-app && npm install
```

## Usage

From the dashboard:

```bash
npm start
```

From the CLI:

```bash
cd remotion-app
npx remotion render MainVideo ../out/final.mp4
```

Before bundling, the render runs `scripts/prepare.mjs`, which:

1. Reads `../workspace/script.txt`. If it's missing, it uses a sample script.
2. Aligns the script with `public/voiceover.mp3` using faster-whisper, if the file exists. Without a voiceover it estimates the timing.
3. Writes `src/data/timeline.json`.

## Script tags

Put tags at the start of a sentence to override what the planner picks:

```text
[shocked] That's over a thousand dollars a year!
[running] Automate it, so you never think about it.
[prop:coffee] You buy coffee every day.
[sign:BUY_NOW] Grab it today.
[shake] Boom.
```

- **Expressions:** `neutral`, `smug`, `shocked`, `thinking`, `angry`
- **Poses:** `idle`, `pointing`, `shrugging`, `running`, `armsUp`
- **Held props:** `phone`, `coffee`, `money`, `briefcase`, `sign`
- **Pop props:** `coin`, `moneyStack`, `clock`, `chartUp`, `chartDown`, `lightning`, `heart`, `check`, `cross`, `exclaim`, `question`, `trophy`, `fire`, `bomb`
- **Accessories:** `topHat`, `cap`, `glasses`, `sunglasses`, `tie`, `crown`
- **Effects:** `sweat`, `steam`, `lightbulb`, `question`

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `WHISPER_MODEL` | `base.en` | faster-whisper model |
| `WHISPER_DEVICE` | `cpu` | Set to `cuda` if cuBLAS/cuDNN are installed |
| `PYTHON` | `python` | Python executable |
| `REMOTION_SKIP_PREPARE` | unset | Set to `1` to skip timeline generation |
