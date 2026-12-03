# Changelog

## v0.3.0 - 2026-12-04

### Added
- **Start models** / **Stop models** button. Generate stays disabled until Ollama and ComfyUI are running and their models are loaded.
- Stopping closes Ollama (with its tray app), ComfyUI, whisper alignment and LoRA training, and cancels any render.
- Models also shut down when the dashboard server is stopped with Ctrl+C or its window is closed.
- Side panel with each model's state (starting, running, stopping, stopped) and its CPU, RAM and VRAM.
- Live usage meters for this project's CPU, RAM and VRAM, plus total GPU memory and load.
- API: `/api/models`, `/api/models/start`, `/api/models/stop` and `/api/usage`.

### Changed
- `POST /api/jobs` returns 409 until the models are running.

### Fixed
- Posting a job without a form body returned a server error.

## v0.2.0 - 2026-12-04

### Added
- Dashboard to paste a script, upload a voiceover and optional music, follow render progress and manage finished videos.
- Cut-out puppet characters: a suited boss and blue, green and yellow tank-top cast, with 12 expressions and 18 keyframed actions.
- Lip-sync from the voiceover's loudness, with a word-timing fallback.
- Marker captions with a highlighter swash that wipes in as each word is spoken.
- Sound effects synthesized with ffmpeg (pop, whoosh, ding, boom, buzz, tick), replaceable with your own files.
- Scenes with graph-paper themes and ink wipe or iris transitions. New tags: `scene`, `paper`, `sky`, `mint`, `peach`, `dark`.
- Local AI director (Ollama) that picks actions, expressions, props, metaphors and scene splits.
- Local image generation (ComfyUI) for metaphor stickers, with background cutout and a prompt cache. Full scene paintings with `AI_SCENES=1`.
- Style LoRA tooling: bootstrap, dataset, training on 8 GB and epoch comparison.
- Health checks for Ollama and ComfyUI, and Direct and Images steps in the dashboard.

### Changed
- The old stick figure is replaced by the puppet, on a bigger stage.
- Backgrounds follow the reference style: cream graph paper with big metaphor props.

### Fixed
- Repetitive director output from the small model.
- Held props clashing with poses where the hands are busy.
- Grey or full-frame sticker backgrounds in the cutout.
- Trainer crash from Windows console encoding.

## v0.1.0 - 2026-12-03

- Script and voiceover to a 1080x1920 stickman video with faster-whisper word timing, rule-based beats, captions, camera moves and cartoon props.
