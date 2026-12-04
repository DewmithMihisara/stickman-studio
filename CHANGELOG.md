# Changelog

## v0.4.1 - 2026-12-04

### Fixed
- Videos now follow the story more closely. The AI director plans 5 lines at a time with the whole script as context, instead of all lines at once.
- Pictures show the real thing a line talks about (chips, servers, a power plant) instead of loose metaphors, and logos are skipped.
- Pop icons only appear when the line says a matching word, so lightning and clocks no longer show up on almost every line.
- Expressions follow the mood of each line; problems read as shocked or worried rather than angry.
- A second character walks in when a line mentions a group such as critics, investors, competitors or people.
- Without the AI director, power words get a lightning pop and big money words get a money stack.

## v0.4.0 - 2026-12-04

### Added
- Six side characters that replace the tank-top cast: beginner (hoodie), founder (turtleneck and glasses), skeptic (sweater), investor (blazer and watch), worker (apron and cap) and employee (shirt and tie).
- Two characters on screen: `with:<character>` walks a guest in next to the boss until `solo`. The guest reacts to the boss, and the AI director can bring one in on its own.
- Drawn background sets: studio, office, finance, home and city, with floors that recede into the distance. Each scene picks one from its words, or from a `set:<name>` tag.
- Comic burst behind the character with `burst`, and on its own for shocked, angry or panic outbursts (at most every 8 seconds).
- `tired` expression.
- Body language that follows stressed words in the voiceover.

### Changed
- Puppet rig: legs bend at the knee towards foot targets, joints are rounded, and the face can turn.
- Moves now wind up, overshoot and settle; the head and forearms trail slightly behind, and the character breathes and shifts weight when idle.
- Every action is redone from the pose references; walk and run are drawn side-on.
- Bigger eyes, bolder brows and a larger mouth. Only the boss wears gloves.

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
