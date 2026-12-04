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

### Dashboard

```bash
npm start
```

Open <http://localhost:4000> (set `PORT` to change it), then:

1. Press **Start models** in the side panel. It starts Ollama and ComfyUI and turns into **Stop models** when both are ready (about 30 s).
2. Paste the script.
3. Drop in the voiceover MP3, plus optional background music.
4. Press **Generate video**. It stays disabled until the models are running.

**Stop models** cancels any render and closes Ollama (including its tray app), ComfyUI, whisper alignment and LoRA training. Stopping the server with Ctrl+C or closing its window does the same. A force-kill from Task Manager cannot clean up, so press **Stop models** first in that case.

The side panel lists each model (Ollama, ComfyUI, Whisper, LoRA training, the renderer and the dashboard server) with its state and live CPU, RAM and VRAM. The usage meters count only this project's processes. VRAM per process comes from Windows GPU counters, so live usage needs Windows.

The progress panel shows each stage, an ETA and the renderer log, and you can cancel a render. Finished videos are saved to `out/<date>_<title>.mp4` and listed in the library, where you can play, download or delete them.

API:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Dependency checks (`?force=1` to re-run) |
| `GET` | `/api/models` | Model state: `stopped`, `starting`, `running`, `stopping`, `partial` or `error` |
| `POST` | `/api/models/start` | Start Ollama and ComfyUI |
| `POST` | `/api/models/stop` | Stop every model process |
| `GET` | `/api/usage` | Live CPU, RAM and VRAM per model, or `null` while the first sample is taken |
| `POST` | `/api/jobs` | Start a render (multipart: `script`, `audio`, optional `music`). Returns 409 until the models are running |
| `GET` | `/api/jobs/active` | The running job, or `null` |
| `GET` | `/api/jobs/:id` | Job status, progress, warnings and log |
| `POST` | `/api/jobs/:id/cancel` | Cancel a running job |
| `GET` | `/api/videos` | Rendered videos |
| `DELETE` | `/api/videos/:name` | Delete a video |

### CLI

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
[with:skeptic] Critics say it will never work.
[solo] But here's the thing.
```

- **Expressions:** `neutral`, `happy`, `smug`, `shocked`, `panic`, `thinking`, `angry`, `sad`, `laughing`, `confused`, `determined`, `deadpan`, `tired`
- **Actions:** `talk`, `point`, `present`, `wave`, `walk`, `run`, `jump`, `celebrate`, `facepalm`, `think`, `shrug`, `crossArms`, `panic`, `fistShake`, `handsOnHips`, `thumbsUp`, `stop`
- **Poses:** `idle`, `pointing`, `shrugging`, `running`, `armsUp`
- **Held props:** `phone`, `coffee`, `money`, `briefcase`, `sign`
- **Pop props:** `coin`, `moneyStack`, `clock`, `chartUp`, `chartDown`, `lightning`, `heart`, `check`, `cross`, `exclaim`, `question`, `trophy`, `fire`, `bomb`
- **Accessories:** `topHat`, `cap`, `glasses`, `sunglasses`, `tie`, `crown`
- **Effects:** `sweat`, `steam`, `lightbulb`, `question`
- **Second character:** `with:beginner`, `with:founder`, `with:skeptic`, `with:investor`, `with:worker` or `with:employee` walks that character in next to the boss. They stay until `solo` or another `with:` tag. The AI director can also bring one in when a line is about that kind of person.
- **Scenes:** `scene` starts a new scene. `paper`, `sky`, `mint`, `peach` or `dark` also picks its background.
- **Sets:** `set:studio`, `set:office`, `set:finance`, `set:home` or `set:city` picks the room drawn behind the character. Without a tag, the set comes from words in the scene, and the same set never shows more than twice in a row.
- **Burst:** `burst` puts colourful comic rays behind the character. Shocked, angry and panic exclamations get one on their own, at most every 8 seconds.

Without tags, the scene changes at a sentence break at most every 6 seconds, using a wipe or an iris transition.

## Sound effects

`prepare` synthesizes `pop`, `whoosh`, `ding`, `boom`, `buzz` and `tick` into `remotion-app/public/sfx/` when they are missing. To use your own sounds, replace those `.wav` files and keep the names.

## AI pipeline (optional)

Everything runs locally. If a service is missing, that step is skipped and the rule-based director is used.

1. **Director:** install [Ollama](https://ollama.com) and run `ollama pull qwen2.5:7b`. It picks an action, expression, props and a metaphor for each line, and splits the video into 3–5 scenes.
2. **Images:** extract the ComfyUI portable build to `D:/ai/ComfyUI_windows_portable` and put `DreamShaperXL_Lightning-SFW.safetensors` in `ComfyUI/models/checkpoints`. `prepare` starts ComfyUI when it is needed and draws a big sticker for each metaphor. Scenes use graph-paper backgrounds like the references. Set `AI_SCENES=1` to paint a full background per scene instead.
3. **Cache:** generated images are saved in `workspace/assets/` by prompt, so they are reused across videos. `workspace/assets/index.json` lists them.

The director's plan is cached in `remotion-app/.cache/`. Script tags still override what the director picks.

## Style LoRA (experimental)

`scripts/lora/` can train a style LoRA with kohya sd-scripts on an 8 GB GPU:

1. `node scripts/lora/bootstrap.mjs` generates candidates into `workspace/lora/candidates/`.
2. List the good ones in `workspace/lora/keep.json` and run `node scripts/lora/dataset.mjs`. The references in `workspace/reference/` are added with 4x weight.
3. `node scripts/lora/train.mjs` trains for about 30 minutes, then `node scripts/lora/compare.mjs` renders each saved epoch next to the base model.
4. Copy the chosen file to `ComfyUI/models/loras/stkstyle.safetensors` to turn it on.

It needs 20 or more images that really are in the target style. With only the 6 references, the first LoRA drifted from them, so it is not installed.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `WHISPER_MODEL` | `base.en` | faster-whisper model |
| `WHISPER_DEVICE` | `cpu` | Set to `cuda` if cuBLAS/cuDNN are installed |
| `PYTHON` | `python` | Python executable |
| `REMOTION_SKIP_PREPARE` | unset | Set to `1` to skip timeline generation |
| `AI` | unset | Set to `0` to turn off the AI director and images |
| `AI_IMAGES` | unset | Set to `0` to keep the AI director but skip images |
| `AI_SCENES` | unset | Set to `1` to paint full scene backgrounds |
| `COMFY_LORA` / `COMFY_LORA_STRENGTH` | `stkstyle.safetensors` / `0.8` | Style LoRA, used only if the file is in `ComfyUI/models/loras` |
| `OLLAMA_URL` / `OLLAMA_MODEL` | `http://127.0.0.1:11434` / `qwen2.5:7b` | Director model |
| `COMFY_URL` / `COMFY_DIR` | `http://127.0.0.1:8188` / `D:/ai/ComfyUI_windows_portable` | Image server |
| `OLLAMA_EXE` | `%LOCALAPPDATA%/Programs/Ollama/ollama.exe` | Ollama binary used by **Start models** |
| `AI_DIR` | `D:/ai` | Processes running from here are stopped by **Stop models** |
| `COMFY_CHECKPOINT` | `DreamShaperXL_Lightning-SFW.safetensors` | Image model |
