# Changelog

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
