const fs = require('fs');
const { execFile } = require('child_process');
const { REMOTION_CLI } = require('./config');

const PYTHON = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

const run = (cmd, args) =>
    new Promise((resolve) => {
        execFile(cmd, args, { timeout: 30000 }, (err, stdout, stderr) => {
            resolve({ ok: !err, out: `${stdout}${stderr}`.trim() });
        });
    });

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5:7b';
const COMFY_URL = process.env.COMFY_URL || 'http://127.0.0.1:8188';
const COMFY_DIR = process.env.COMFY_DIR || 'D:/ai/ComfyUI_windows_portable';

const getJson = async (url) => {
    try {
        const r = await fetch(url, { signal: AbortSignal.timeout(2000) });
        return r.ok ? await r.json() : null;
    } catch {
        return null;
    }
};

const firstLine = (s) => s.split(/\r?\n/)[0].slice(0, 80);

const checks = [
    {
        name: 'Remotion',
        test: async () => {
            const ok = fs.existsSync(REMOTION_CLI);
            return { ok, detail: ok ? 'installed' : 'run npm install in remotion-app' };
        },
    },
    {
        name: 'ffmpeg',
        test: async () => {
            const r = await run('ffmpeg', ['-version']);
            return { ok: r.ok, detail: r.ok ? firstLine(r.out) : 'not found on PATH' };
        },
    },
    {
        name: 'ffprobe',
        test: async () => {
            const r = await run('ffprobe', ['-version']);
            return { ok: r.ok, detail: r.ok ? firstLine(r.out) : 'not found on PATH' };
        },
    },
    {
        name: 'Python',
        test: async () => {
            const r = await run(PYTHON, ['--version']);
            return { ok: r.ok, detail: r.ok ? firstLine(r.out) : `${PYTHON} not found` };
        },
    },
    {
        name: 'Ollama',
        optional: true,
        test: async () => {
            const tags = await getJson(`${OLLAMA_URL}/api/tags`);
            if (!tags) return { ok: false, detail: 'not running, AI director off' };
            const has = tags.models.some((m) => m.name.split(':latest')[0] === OLLAMA_MODEL);
            return { ok: has, detail: has ? OLLAMA_MODEL : `ollama pull ${OLLAMA_MODEL}` };
        },
    },
    {
        name: 'ComfyUI',
        optional: true,
        test: async () => {
            if (await getJson(`${COMFY_URL}/system_stats`)) return { ok: true, detail: 'running' };
            const installed = fs.existsSync(`${COMFY_DIR}/python_embeded/python.exe`);
            return { ok: installed, detail: installed ? 'installed, starts on demand' : 'not installed, AI images off' };
        },
    },
    {
        name: 'faster-whisper',
        test: async () => {
            const r = await run(PYTHON, ['-c', 'import faster_whisper as f; print(f.__version__)']);
            return { ok: r.ok, detail: r.ok ? `v${firstLine(r.out)}` : 'pip install faster-whisper' };
        },
    },
];

let cache = null;
let cachedAt = 0;

const getHealth = async (force = false) => {
    if (!force && cache && Date.now() - cachedAt < 60000) return cache;
    const results = await Promise.all(
        checks.map(async (c) => ({ name: c.name, optional: !!c.optional, ...(await c.test()) })),
    );
    cache = { ok: results.every((r) => r.ok || r.optional), checks: results };
    cachedAt = Date.now();
    return cache;
};

module.exports = { getHealth };
