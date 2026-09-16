"""Usage: python align.py <audio.mp3> <words.json> -> JSON word timings on stdout."""
import difflib
import json
import os
import re
import shutil
import subprocess
import sys

import numpy as np

from faster_whisper import WhisperModel


def norm(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def load_audio(path: str):
    """Decode to 16 kHz mono float32 via ffmpeg."""
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        return path  # let faster-whisper decode it itself
    raw = subprocess.run(
        [ffmpeg, "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
        check=True,
        capture_output=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def main() -> None:
    audio_path, words_path = sys.argv[1], sys.argv[2]
    with open(words_path, encoding="utf8") as f:
        script_words = json.load(f)

    model_name = os.environ.get("WHISPER_MODEL", "base.en")
    print(f"[align] loading faster-whisper model '{model_name}'", file=sys.stderr)
    device = os.environ.get("WHISPER_DEVICE", "cpu")  # "cuda" needs cuBLAS/cuDNN installed
    try:
        # Skip the Hugging Face Hub network check when the model is already cached.
        model = WhisperModel(model_name, device=device, compute_type="int8", local_files_only=True)
    except Exception:
        print("[align] model not cached yet - downloading", file=sys.stderr)
        model = WhisperModel(model_name, device=device, compute_type="int8")
    # No initial_prompt: feeding the script as a prompt makes whisper skip speech.
    segments, info = model.transcribe(
        load_audio(audio_path),
        word_timestamps=True,
        vad_filter=False,
    )
    heard = [w for seg in segments for w in (seg.words or [])]
    print(f"[align] whisper heard {len(heard)} words, {info.duration:.2f}s", file=sys.stderr)

    a = [norm(w) for w in script_words]
    b = [norm(w.word) for w in heard]
    timings: list = [None] * len(script_words)
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    matched = 0
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            matched += i2 - i1
            for k in range(i2 - i1):
                hw = heard[j1 + k]
                timings[i1 + k] = (hw.start, hw.end)
        elif tag == "replace" and j2 > j1:
            # Spread the heard span evenly across the script words it replaced.
            start, end = heard[j1].start, heard[j2 - 1].end
            n = i2 - i1
            for k in range(n):
                timings[i1 + k] = (
                    start + (end - start) * k / n,
                    start + (end - start) * (k + 1) / n,
                )
    if matched < 0.4 * len(script_words):
        sys.exit(
            f"[align] only {matched}/{len(script_words)} script words matched the audio - "
            "does script.txt match the voiceover?"
        )

    # Interpolate any remaining gaps between known neighbours.
    n = len(timings)
    i = 0
    while i < n:
        if timings[i] is not None:
            i += 1
            continue
        j = i
        while j < n and timings[j] is None:
            j += 1
        left = timings[i - 1][1] if i > 0 else 0.0
        right = timings[j][0] if j < n else min(info.duration, left + 0.35 * (j - i))
        span = max(right - left, 0.1 * (j - i))
        for k in range(i, j):
            idx = k - i
            timings[k] = (
                left + span * idx / (j - i),
                left + span * (idx + 1) / (j - i),
            )
        i = j

    out = {
        "duration": float(info.duration),
        "matched": matched,
        "words": [{"start": round(s, 3), "end": round(e, 3)} for s, e in timings],
    }
    print(json.dumps(out))


if __name__ == "__main__":
    main()
